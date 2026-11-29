import { DEFAULT_RECOMMENDATION_WEIGHTS } from '../store/notificationStore';
import { supabase, isSupabaseConfigured } from './supabaseClient';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeWeights(weights = DEFAULT_RECOMMENDATION_WEIGHTS) {
  const merged = { ...DEFAULT_RECOMMENDATION_WEIGHTS, ...weights };
  const total = Object.values(merged).reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0);
  if (total <= 0) return DEFAULT_RECOMMENDATION_WEIGHTS;
  return Object.fromEntries(
    Object.entries(merged).map(([k, v]) => [k, Math.max(0, Number(v) || 0) / total])
  );
}

/**
 * Derives implicit user affinity from saved jobs, applications, and recently viewed items.
 */
export function buildInteractionAffinity(
  allOpportunities = [],
  { savedIds = [], appliedJobIds = [], recentlyViewed = [] } = {}
) {
  const categoryCounts = {};
  const skillCounts = {};
  const interactedIds = new Set([
    ...savedIds,
    ...appliedJobIds,
    ...recentlyViewed.map((j) => j.id),
  ]);

  allOpportunities.forEach((item) => {
    if (!interactedIds.has(item.id)) return;
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
    (item.skills || []).forEach((s) => {
      const key = s.toLowerCase();
      skillCounts[key] = (skillCounts[key] || 0) + 1;
    });
  });

  return { categoryCounts, skillCounts, totalInteractions: interactedIds.size };
}

/**
 * Explainable weighted baseline recommendation engine.
 * Explicitly labeled as rule-based weighted scoring (`weighted-baseline-v1`),
 * never claiming to be a trained ML prediction.
 */
export function computePersonalizedRecommendation({
  job,
  candidateProfile,
  distanceKm,
  preferredCategories = ['job'],
  weights = DEFAULT_RECOMMENDATION_WEIGHTS,
  affinity = { categoryCounts: {}, skillCounts: {}, totalInteractions: 0 },
}) {
  const w = normalizeWeights(weights);
  const jobSkills = Array.isArray(job?.skills) ? job.skills : [];
  const candidateSkills = Array.isArray(candidateProfile?.skills) ? candidateProfile.skills : [];
  const candSet = new Set(candidateSkills.map((s) => s.toLowerCase()));

  const matchedSkills = jobSkills.filter((s) => candSet.has(s.toLowerCase()));
  const missingSkills = jobSkills.filter((s) => !candSet.has(s.toLowerCase()));

  // 1. Skill factor (0..1)
  const skillFactor = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.6;

  // 2. Location relevance factor (0..1)
  let locationFactor = 0.5;
  let locationRelevance = 'Moderate proximity';
  if (typeof distanceKm === 'number') {
    if (distanceKm <= 3) {
      locationFactor = 1.0;
      locationRelevance = 'Very close (< 3 km)';
    } else if (distanceKm <= 10) {
      locationFactor = 0.85;
      locationRelevance = 'Nearby (< 10 km)';
    } else if (distanceKm <= 25) {
      locationFactor = 0.65;
      locationRelevance = 'Within district radius';
    } else if (distanceKm <= 60) {
      locationFactor = 0.4;
      locationRelevance = 'Regional hub';
    } else {
      locationFactor = 0.2;
      locationRelevance = 'Other Punjab city';
    }
  }

  // 3. Experience factor (0..1)
  const candExp = Number(candidateProfile?.experience_years ?? 0);
  const minExp = Number(job?.min_experience_years ?? 0);
  const expFactor = candExp >= minExp ? 1.0 : Math.max(0.25, 1 - (minExp - candExp) * 0.25);

  // 4. Education factor (0..1)
  const eduFactor = candidateProfile?.education ? 1.0 : 0.5;

  // 5. Salary factor (0..1)
  let salaryFactor = 0.7;
  if (candidateProfile?.expected_salary_min && job?.salary_max) {
    const normalizedMonthly = job.salary_period === 'day' ? job.salary_max * 26 : job.salary_max;
    salaryFactor = normalizedMonthly >= candidateProfile.expected_salary_min ? 1.0 : 0.3;
  }

  // 6. Category & Interaction History factor (0..1)
  const isPreferredCat = preferredCategories.includes(job?.category);
  const catHistoryCount = affinity.categoryCounts?.[job?.category] || 0;
  const categoryFactor = isPreferredCat ? 1.0 : catHistoryCount > 0 ? 0.8 : 0.35;

  // Interaction history bonus (up to +6% for repeated interest in similar skills/categories)
  const skillAffinityHits = jobSkills.filter(
    (s) => (affinity.skillCounts?.[s.toLowerCase()] || 0) > 0
  ).length;
  const historyBoost = Math.min(6, catHistoryCount * 2 + skillAffinityHits * 1.5);

  const factorBreakdown = {
    skill: Math.round(skillFactor * w.skill * 100),
    location: Math.round(locationFactor * w.location * 100),
    experience: Math.round(expFactor * w.experience * 100),
    education: Math.round(eduFactor * w.education * 100),
    salary: Math.round(salaryFactor * w.salary * 100),
    category: Math.round(categoryFactor * w.category * 100),
  };

  const baseScore =
    (skillFactor * w.skill +
      locationFactor * w.location +
      expFactor * w.experience +
      eduFactor * w.education +
      salaryFactor * w.salary +
      categoryFactor * w.category) *
    100;

  const totalScore = Math.max(0, Math.min(100, Math.round(baseScore + historyBoost)));

  const reasons = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length}/${jobSkills.length} required skills`);
  }
  if (typeof distanceKm === 'number' && distanceKm <= 15) {
    reasons.push(`${locationRelevance} (${distanceKm.toFixed(1)} km)`);
  }
  if (candExp >= minExp) {
    reasons.push('Meets experience criteria');
  }
  if (catHistoryCount > 0 || skillAffinityHits > 0) {
    reasons.push('Aligned with your saved & viewed activity');
  }

  return {
    totalScore,
    matchedSkills,
    missingSkills,
    locationRelevance,
    factorBreakdown,
    reasons,
    modelVersion: 'weighted-baseline-v1',
  };
}

export async function logRecommendationHistory({ candidateId, recommendations = [] }) {
  if (!isSupabaseConfigured || !supabase || !candidateId) return;
  const validRows = recommendations
    .filter((r) => UUID_REGEX.test(r.id))
    .slice(0, 5)
    .map((r) => ({
      candidate_id: candidateId,
      job_id: r.id,
      total_score: r.matchPercentage ?? 0,
      skill_score: r.factorBreakdown?.skill ?? 0,
      location_score: r.factorBreakdown?.location ?? 0,
      experience_score: r.factorBreakdown?.experience ?? 0,
      education_score: r.factorBreakdown?.education ?? 0,
      salary_score: r.factorBreakdown?.salary ?? 0,
      category_score: r.factorBreakdown?.category ?? 0,
      explanation: { reasons: r.matchReasons || [], locationRelevance: r.locationRelevance },
      model_version: r.modelVersion || 'weighted-baseline-v1',
    }));

  if (validRows.length === 0) return;
  await supabase.from('recommendation_history').insert(validRows);
}
