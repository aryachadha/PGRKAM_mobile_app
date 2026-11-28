/**
 * Geospatial & Deterministic Opportunity Matching Utilities
 */

const EARTH_RADIUS_KM = 6371;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * Accurate Haversine distance in kilometers between two lat/lng points.
 */
export function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number'
  ) {
    return null;
  }

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Initial forward azimuth bearing (0-360 degrees) from point 1 to point 2.
 */
export function calculateBearingDegrees(lat1, lon1, lat2, lon2) {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dLambda = toRadians(lon2 - lon1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const theta = Math.atan2(y, x);
  return Math.round((toDegrees(theta) + 360) % 360);
}

export function getCardinalDirection(degrees) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round((degrees % 360) / 45) % 8;
  return dirs[index];
}

/**
 * Transparent baseline weighted scoring model (0-100):
 * - Skill overlap: 40%
 * - Location proximity: 20%
 * - Experience match: 15%
 * - Education match: 10%
 * - Salary alignment: 10%
 * - Category preference: 5%
 */
export function scoreOpportunityForCandidate(job, candidateProfile, distanceKm) {
  const jobSkills = Array.isArray(job?.skills) ? job.skills : [];
  const candidateSkills = Array.isArray(candidateProfile?.skills) ? candidateProfile.skills : [];
  const candLower = new Set(candidateSkills.map((s) => s.toLowerCase()));

  const matchedSkills = jobSkills.filter((s) => candLower.has(s.toLowerCase()));
  const missingSkills = jobSkills.filter((s) => !candLower.has(s.toLowerCase()));

  // 1. Skills (40)
  const skillScore = jobSkills.length > 0 ? (matchedSkills.length / jobSkills.length) * 40 : 24;

  // 2. Location (20)
  let locationScore = 10;
  if (typeof distanceKm === 'number') {
    if (distanceKm <= 3) locationScore = 20;
    else if (distanceKm <= 10) locationScore = 17;
    else if (distanceKm <= 25) locationScore = 13;
    else if (distanceKm <= 60) locationScore = 8;
    else locationScore = 4;
  }

  // 3. Experience (15)
  const candExp = Number(candidateProfile?.experience_years ?? 0);
  const minExp = Number(job?.min_experience_years ?? 0);
  const expScore = candExp >= minExp ? 15 : Math.max(4, 15 - (minExp - candExp) * 4);

  // 4. Education (10)
  const eduScore = candidateProfile?.education ? 10 : 5;

  // 5. Salary (10)
  let salaryScore = 7;
  if (candidateProfile?.expected_salary_min && job?.salary_max) {
    salaryScore = job.salary_max >= candidateProfile.expected_salary_min ? 10 : 3;
  }

  // 6. Category (5)
  const prefCats = candidateProfile?.preferred_job_categories || ['job'];
  const catScore = prefCats.includes(job?.category) ? 5 : 2;

  const totalScore = Math.round(
    skillScore + locationScore + expScore + eduScore + salaryScore + catScore
  );

  const reasons = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length}/${jobSkills.length} required skills`);
  }
  if (typeof distanceKm === 'number' && distanceKm <= 10) {
    reasons.push(`Within ${distanceKm.toFixed(1)} km of your hub`);
  }
  if (candExp >= minExp) {
    reasons.push('Meets experience requirement');
  }

  return {
    totalScore: Math.max(0, Math.min(100, totalScore)),
    matchedSkills,
    missingSkills,
    reasons,
  };
}
