import {
  DEMO_CANDIDATES,
  fetchEmployerApplications,
  fetchEmployerJobs,
  discoverNearbyCandidates,
} from './employerService';
import { fetchMlEvaluationMetrics } from './mlService';

const FUNNEL_STAGE_ORDER = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'shortlisted', label: 'Shortlisted' },
  { key: 'interviewing', label: 'Interviewing' },
  { key: 'hired', label: 'Hired' },
  { key: 'rejected', label: 'Rejected' },
];

/**
 * Pure aggregation for Employer Recruitment Analytics:
 * vacancy conversion, hiring funnel, requested skills vs talent supply,
 * and Punjab district candidate availability trends.
 */
export function computeEmployerAnalytics({
  jobs = [],
  applications = [],
  candidates = DEMO_CANDIDATES,
} = {}) {
  const activeJobs = jobs.filter((j) => j.is_active !== false);
  const totalVacancies = jobs.reduce((sum, j) => sum + (Number(j.vacancies) || 1), 0);
  const totalApplications = applications.length;

  const stageCounts = {};
  FUNNEL_STAGE_ORDER.forEach((stage) => {
    stageCounts[stage.key] = 0;
  });

  let scoreSum = 0;
  applications.forEach((app) => {
    const status = app.status || 'submitted';
    stageCounts[status] = (stageCounts[status] || 0) + 1;
    scoreSum += Number(app.match_score ?? 0);
  });

  const shortlistedOrBeyond =
    (stageCounts.shortlisted || 0) + (stageCounts.interviewing || 0) + (stageCounts.hired || 0);
  const conversionRate =
    totalApplications > 0 ? Math.round((shortlistedOrBeyond / totalApplications) * 100) : 0;
  const vacancyFillRate =
    totalVacancies > 0
      ? Math.min(100, Math.round((shortlistedOrBeyond / totalVacancies) * 100))
      : 0;
  const avgMatchScore = totalApplications > 0 ? Math.round(scoreSum / totalApplications) : 0;

  const funnel = FUNNEL_STAGE_ORDER.map((stage) => {
    const count = stageCounts[stage.key] || 0;
    const percentage = totalApplications > 0 ? Math.round((count / totalApplications) * 100) : 0;
    return {
      key: stage.key,
      label: stage.label,
      count,
      percentage,
    };
  });

  // Skill demand from employer listings vs supply from consented candidates
  const demandMap = {};
  jobs.forEach((job) => {
    (job.skills || []).forEach((skill) => {
      demandMap[skill] = (demandMap[skill] || 0) + 1;
    });
  });

  const supplyMap = {};
  candidates.forEach((cand) => {
    (cand.skills || []).forEach((skill) => {
      const normalized = skill.toLowerCase();
      supplyMap[normalized] = (supplyMap[normalized] || 0) + 1;
    });
  });

  const requestedSkills = Object.entries(demandMap)
    .map(([skill, demandCount]) => ({
      skill,
      demandCount,
      supplyCount: supplyMap[skill.toLowerCase()] || 0,
    }))
    .sort((a, b) => b.demandCount - a.demandCount)
    .slice(0, 6);

  const maxSkillDemand = requestedSkills.reduce((m, item) => Math.max(m, item.demandCount), 1);
  const topSkills = requestedSkills.map((item) => ({
    ...item,
    demandPercent: Math.round((item.demandCount / maxSkillDemand) * 100),
  }));

  // Regional Punjab district availability trends
  const regionMap = {};
  candidates.forEach((cand) => {
    const city = cand.coarse_city || 'Punjab Hub';
    if (!regionMap[city]) {
      regionMap[city] = { city, candidates: 0, availableCount: 0, openJobs: 0 };
    }
    regionMap[city].candidates += 1;
    if (cand.availability_status === 'available') {
      regionMap[city].availableCount += 1;
    }
  });

  jobs.forEach((job) => {
    const city = job.city || 'Punjab Hub';
    if (!regionMap[city]) {
      regionMap[city] = { city, candidates: 0, availableCount: 0, openJobs: 0 };
    }
    regionMap[city].openJobs += 1;
  });

  const regionalRows = Object.values(regionMap).sort(
    (a, b) => b.candidates + b.openJobs - (a.candidates + a.openJobs)
  );
  const maxRegionTotal = regionalRows.reduce(
    (m, row) => Math.max(m, row.candidates, row.openJobs),
    1
  );
  const regionalTrends = regionalRows.map((row) => ({
    ...row,
    candidateBarPercent: Math.round((row.candidates / maxRegionTotal) * 100),
    jobBarPercent: Math.round((row.openJobs / maxRegionTotal) * 100),
  }));

  return {
    kpis: {
      activeJobsCount: activeJobs.length,
      totalVacancies,
      totalApplications,
      conversionRate,
      vacancyFillRate,
      avgMatchScore,
      nearbyTalentCount: candidates.length,
    },
    funnel,
    topSkills,
    regionalTrends,
  };
}

export async function fetchEmployerAnalytics(employerId) {
  const [jobs, applications] = await Promise.all([
    fetchEmployerJobs(employerId),
    fetchEmployerApplications(employerId),
  ]);

  let candidates = DEMO_CANDIDATES;
  if (jobs.length > 0) {
    try {
      const discovered = await discoverNearbyCandidates({
        job: jobs[0],
        radiusKm: 120,
        requiredSkills: [],
        minExperience: 0,
        educationFilter: 'all',
      });
      if (Array.isArray(discovered) && discovered.length > 0) {
        candidates = discovered;
      }
    } catch (_err) {
      candidates = DEMO_CANDIDATES;
    }
  }

  const analytics = computeEmployerAnalytics({ jobs, applications, candidates });
  const mlEvaluation = await fetchMlEvaluationMetrics({ k: 5 });

  return {
    ...analytics,
    mlEvaluation,
  };
}
