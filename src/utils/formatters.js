/**
 * Shared formatting helpers for GeoCareer AR
 */

const EMPLOYMENT_LABELS = {
  full_time: 'Full-Time',
  part_time: 'Part-Time',
  gig: 'Gig Work',
  internship: 'Internship',
  contract: 'Contract',
  training: 'Program',
};

const CATEGORY_LABELS = {
  job: 'Job',
  gig: 'Gig',
  skill: 'Skill Program',
  counselling: 'Foreign Counselling',
};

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
  if (minSalary && maxSalary && minSalary !== maxSalary) {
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

export function formatShortDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatEmploymentType(type) {
  return EMPLOYMENT_LABELS[type] || 'Full-Time';
}

export function formatCategoryLabel(category) {
  return CATEGORY_LABELS[category] || 'Opportunity';
}
