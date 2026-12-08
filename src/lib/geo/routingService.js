import {
  buildHazardBuffers,
  findRouteHazardIntersections,
  generateDetourWaypoints,
} from './turfHelpers';

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const ORS_URL = 'https://api.openrouteservice.org/v2/directions/driving-car/geojson';

async function fetchOsrmRoutes(waypoints, alternatives = true) {
  const coordStr = waypoints.map((w) => `${w.longitude},${w.latitude}`).join(';');
  const url = `${OSRM_BASE}/${coordStr}?overview=full&geometries=geojson&alternatives=${alternatives ? '3' : 'false'}&steps=false`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Routing service returned HTTP ${res.status}`);
  }
  const data = await res.json();
  if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error(data.message || 'No drivable route found between these points.');
  }

  return data.routes.map((r, idx) => ({
    id: `osrm-${idx}`,
    geometry: r.geometry,
    distanceMeters: r.distance,
    durationSeconds: r.duration,
    provider: 'OSRM',
  }));
}

async function fetchOrsAvoidRoute(origin, destination, hazardPolygons, apiKey) {
  if (!apiKey || !hazardPolygons.length) return null;

  const multiPolygon = {
    type: 'MultiPolygon',
    coordinates: hazardPolygons.map((poly) => poly.geometry.coordinates),
  };

  const res = await fetch(ORS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: apiKey,
    },
    body: JSON.stringify({
      coordinates: [
        [origin.longitude, origin.latitude],
        [destination.longitude, destination.latitude],
      ],
      options: {
        avoid_polygons: multiPolygon,
      },
    }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  const feature = data?.features?.[0];
  if (!feature?.geometry) return null;

  const summary = feature.properties?.summary || {};
  return {
    id: 'ors-avoid',
    geometry: feature.geometry,
    distanceMeters: summary.distance ?? 0,
    durationSeconds: summary.duration ?? 0,
    provider: 'OpenRouteService',
  };
}

function evaluateRoute(route, hazardBuffers) {
  const { intersectingHazards, hazardCount } = findRouteHazardIntersections(
    route.geometry,
    hazardBuffers
  );
  return {
    ...route,
    intersectingHazards,
    hazardCount,
  };
}

/**
 * Plans a route from `origin` to `destination` while checking all active
 * RoadWatch hazard buffers. If the primary route intersects any active hazards,
 * finds or synthesizes a hazard-avoiding alternative route.
 */
export async function planHazardAwareRoute({ origin, destination, issues = [] }) {
  if (!origin || !destination) {
    throw new Error('Both origin and destination are required.');
  }

  const hazardBuffers = buildHazardBuffers(issues);
  const rawRoutes = await fetchOsrmRoutes([origin, destination], true);
  const evaluated = rawRoutes.map((r) => evaluateRoute(r, hazardBuffers));

  const primaryRoute = evaluated[0];

  // Primary route is already hazard-free
  if (primaryRoute.hazardCount === 0) {
    return {
      status: 'clear',
      primaryRoute,
      safeRoute: primaryRoute,
      avoidedHazards: [],
      hazardBuffers,
    };
  }

  // Check if OSRM already returned a clean alternative
  const cleanAlternative = evaluated
    .slice(1)
    .filter((r) => r.hazardCount === 0)
    .sort((a, b) => a.durationSeconds - b.durationSeconds)[0];

  if (cleanAlternative) {
    return {
      status: 'rerouted',
      primaryRoute,
      safeRoute: cleanAlternative,
      avoidedHazards: primaryRoute.intersectingHazards,
      hazardBuffers,
    };
  }

  // Try OpenRouteService avoid_polygons if optional API key is configured
  const orsApiKey = import.meta.env.VITE_ORS_API_KEY;
  if (orsApiKey) {
    try {
      const intersectingIds = new Set(primaryRoute.intersectingHazards.map((h) => h.id));
      const relevantBuffers = hazardBuffers
        .filter((b) => intersectingIds.has(b.issue.id))
        .map((b) => b.polygon);
      const orsRoute = await fetchOrsAvoidRoute(origin, destination, relevantBuffers, orsApiKey);
      if (orsRoute) {
        const evaluatedOrs = evaluateRoute(orsRoute, hazardBuffers);
        if (evaluatedOrs.hazardCount < primaryRoute.hazardCount) {
          return {
            status: evaluatedOrs.hazardCount === 0 ? 'rerouted' : 'partial_avoidance',
            primaryRoute,
            safeRoute: evaluatedOrs,
            avoidedHazards: primaryRoute.intersectingHazards.filter(
              (h) => !evaluatedOrs.intersectingHazards.some((eh) => eh.id === h.id)
            ),
            hazardBuffers,
          };
        }
      }
    } catch (err) {
      console.warn('[routingService] ORS fallback to OSRM detour:', err.message);
    }
  }

  // Synthesize perpendicular bypass waypoints using turf.js and re-query OSRM
  const detourWaypoints = generateDetourWaypoints(
    origin,
    destination,
    primaryRoute.intersectingHazards
  );

  const detourResults = await Promise.allSettled(
    detourWaypoints.map((wp) => fetchOsrmRoutes([origin, wp, destination], false))
  );

  const candidateDetours = [];
  for (const res of detourResults) {
    if (res.status === 'fulfilled' && res.value?.[0]) {
      candidateDetours.push(evaluateRoute(res.value[0], hazardBuffers));
    }
  }

  // Prefer 0-hazard shortest route, else lowest-hazard shortest route
  candidateDetours.sort((a, b) => {
    if (a.hazardCount !== b.hazardCount) return a.hazardCount - b.hazardCount;
    return a.durationSeconds - b.durationSeconds;
  });

  const bestDetour = candidateDetours[0];

  if (bestDetour && bestDetour.hazardCount < primaryRoute.hazardCount) {
    const stillHitIds = new Set(bestDetour.intersectingHazards.map((h) => h.id));
    const avoided = primaryRoute.intersectingHazards.filter((h) => !stillHitIds.has(h.id));

    return {
      status: bestDetour.hazardCount === 0 ? 'rerouted' : 'partial_avoidance',
      primaryRoute,
      safeRoute: bestDetour,
      avoidedHazards: avoided,
      hazardBuffers,
    };
  }

  return {
    status: 'no_detour_found',
    primaryRoute,
    safeRoute: null,
    avoidedHazards: [],
    hazardBuffers,
  };
}

