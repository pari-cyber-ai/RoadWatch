import { distance, point } from '@turf/turf';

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

