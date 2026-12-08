import {
  bearing,
  booleanIntersects,
  buffer,
  destination,
  distance,
  lineString,
  point,
} from '@turf/turf';

/**
 * Finds active (unresolved/non-rejected) issues of the same category
 * within `radiusMeters` of the candidate coordinates using turf.distance.
 */
export function findNearbyDuplicates({
  latitude,
  longitude,
  category,
  issues = [],
  radiusMeters = 50,
}) {
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !category ||
    !Array.isArray(issues)
  ) {
    return [];
  }

  const candidate = point([longitude, latitude]);

  return issues
    .filter((issue) => {
      if (!issue || issue.category !== category) return false;
      if (issue.status === 'resolved' || issue.status === 'rejected') return false;
      if (typeof issue.latitude !== 'number' || typeof issue.longitude !== 'number') return false;

      const existing = point([issue.longitude, issue.latitude]);
      const distMeters = distance(candidate, existing, { units: 'meters' });
      return distMeters <= radiusMeters;
    })
    .map((issue) => {
      const existing = point([issue.longitude, issue.latitude]);
      const distMeters = Math.round(distance(candidate, existing, { units: 'meters' }));
      return { ...issue, distance_m: distMeters };
    })
    .sort((a, b) => a.distance_m - b.distance_m);
}

/**
 * Builds turf.buffer GeoJSON polygons around all active (unresolved) issues.
 */
export function buildHazardBuffers(issues = []) {
  return issues
    .filter(
      (issue) =>
        issue &&
        issue.status !== 'resolved' &&
        issue.status !== 'rejected' &&
        typeof issue.latitude === 'number' &&
        typeof issue.longitude === 'number'
    )
    .map((issue) => {
      const radiusMeters = issue.impact_radius_m || 50;
      const pt = point([issue.longitude, issue.latitude]);
      const polygon = buffer(pt, radiusMeters, { units: 'meters', steps: 24 });
      polygon.properties = {
        issueId: issue.id,
        category: issue.category,
        severity: issue.severity,
        title: issue.title,
        impact_radius_m: radiusMeters,
      };
      return { issue, polygon };
    });
}

/**
 * Checks which active hazard buffer polygons intersect a GeoJSON LineString route.
 */
export function findRouteHazardIntersections(routeGeometry, hazardBuffers = []) {
  if (!routeGeometry?.coordinates?.length || !hazardBuffers.length) {
    return { intersectingHazards: [], hazardCount: 0 };
  }

  const routeFeature = lineString(routeGeometry.coordinates);
  const intersectingHazards = [];

  for (const item of hazardBuffers) {
    if (booleanIntersects(routeFeature, item.polygon)) {
      intersectingHazards.push(item.issue);
    }
  }

  return {
    intersectingHazards,
    hazardCount: intersectingHazards.length,
  };
}

/**
 * Generates perpendicular bypass waypoints around blocking hazards using
 * turf.bearing and turf.destination so OSRM can route around blocked segments.
 */
export function generateDetourWaypoints(origin, destinationCoords, blockingHazards = []) {
  if (!blockingHazards.length) return [];

  const originPt = point([origin.longitude, origin.latitude]);
  const destPt = point([destinationCoords.longitude, destinationCoords.latitude]);
  const routeBearing = bearing(originPt, destPt);

  // Pick the highest-radius (or first) blocking hazard as primary detour anchor
  const anchor = [...blockingHazards].sort(
    (a, b) => (b.impact_radius_m || 50) - (a.impact_radius_m || 50)
  )[0];

  const anchorPt = point([anchor.longitude, anchor.latitude]);
  const baseRadiusM = anchor.impact_radius_m || 80;
  const offsetDistancesKm = [
    (baseRadiusM + 220) / 1000,
    (baseRadiusM + 550) / 1000,
  ];

  const candidates = [];
  for (const offsetKm of offsetDistancesKm) {
    for (const deltaAngle of [90, -90]) {
      const detourPt = destination(anchorPt, offsetKm, routeBearing + deltaAngle, {
        units: 'kilometers',
      });
      const [lng, lat] = detourPt.geometry.coordinates;
      candidates.push({
        latitude: lat,
        longitude: lng,
      });
    }
  }

  return candidates;
}

/**
 * Converts GeoJSON [lng, lat] coordinates to Leaflet [lat, lng] pairs.
 */
export function geoJsonCoordsToLatLngs(coordinates = []) {
  return coordinates.map(([lng, lat]) => [lat, lng]);
}
