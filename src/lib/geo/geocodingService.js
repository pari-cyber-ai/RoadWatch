const reverseCache = new Map();
const searchCache = new Map();

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';

/**
 * Reverse-geocodes (latitude, longitude) to a concise human-readable address
 * using OpenStreetMap Nominatim, with in-memory caching.
 */
export async function reverseGeocode(latitude, longitude) {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return '';

  const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  if (reverseCache.has(cacheKey)) {
    return reverseCache.get(cacheKey);
  }

  try {
    const url = new URL(`${NOMINATIM_BASE}/reverse`);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', String(latitude));
    url.searchParams.set('lon', String(longitude));
    url.searchParams.set('zoom', '17');

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Nominatim HTTP ${res.status}`);
    }

    const data = await res.json();
    const addr = data.address || {};
    const parts = [
      addr.road || addr.pedestrian || addr.suburb || addr.neighbourhood,
      addr.city_district || addr.city || addr.town || addr.village,
      addr.state,
    ].filter(Boolean);

    const formatted =
      parts.length > 0 ? parts.join(', ') : data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    reverseCache.set(cacheKey, formatted);
    return formatted;
  } catch (err) {
    console.warn('[geocodingService] Reverse geocoding failed:', err.message);
    return '';
  }
}

/**
 * Forward-geocodes a place/area query via Nominatim for map centering.
 */
export async function searchLocation(query) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 3) return [];

  const cacheKey = trimmed.toLowerCase();
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }

  try {
    const url = new URL(`${NOMINATIM_BASE}/search`);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('q', trimmed);
    url.searchParams.set('limit', '5');

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Nominatim HTTP ${res.status}`);
    }

    const data = await res.json();
    const results = (Array.isArray(data) ? data : []).map((item) => ({
      displayName: item.display_name,
      latitude: Number(item.lat),
      longitude: Number(item.lon),
    }));

    searchCache.set(cacheKey, results);
    return results;
  } catch (err) {
    console.warn('[geocodingService] Forward geocoding failed:', err.message);
    return [];
  }
}

