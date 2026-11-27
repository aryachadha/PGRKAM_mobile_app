/**
 * Shared formatting helpers for GeoCareer AR
 */

export function formatSalaryRange(minSalary, maxSalary, period = 'mo') {
  if (!minSalary && !maxSalary) return 'Salary undisclosed';
  const formatINR = (num) => {
    if (num >= 100000) {
      return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    }
    if (num >= 1000) {
      return `₹${Math.round(num / 1000)}K`;
    }
    return `₹${num}`;
  };
  if (minSalary && maxSalary) {
    return `${formatINR(minSalary)} - ${formatINR(maxSalary)}/${period}`;
  }
  return `${formatINR(minSalary || maxSalary)}/${period}`;
}

export function formatDistance(distanceKm) {
  if (distanceKm === null || distanceKm === undefined) return 'Nearby';
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}
