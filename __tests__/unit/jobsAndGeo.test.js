import {
  calculateBearingDegrees,
  calculateHaversineKm,
  getCardinalDirection,
  scoreOpportunityForCandidate,
} from '../../src/utils/geo';
import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';
import { enrichOpportunities, filterAndSortOpportunities } from '../../src/services/jobsService';
import { resetLocalMemoryCacheForTests } from '../../src/database/sqliteClient';
import {
  fetchApplications,
  fetchRecentlyViewed,
  fetchSavedJobIds,
  recordJobView,
  submitJobApplication,
  toggleSaveJob,
  withdrawApplication,
} from '../../src/services/candidateService';

describe('Geospatial Math & Deterministic Matching', () => {
  it('computes accurate Haversine distance and cardinal bearing', () => {
    expect(calculateHaversineKm(30.7333, 76.7794, 30.7333, 76.7794)).toBe(0);
    const chdToMohali = calculateHaversineKm(30.7333, 76.7794, 30.7046, 76.7179);
    expect(chdToMohali).toBeGreaterThan(5);
    expect(chdToMohali).toBeLessThan(9);

    const north = calculateBearingDegrees(30.7, 76.7, 31.0, 76.7);
    expect(getCardinalDirection(north)).toBe('N');
  });

  it('scores skill-matched nearby jobs higher than unmatched distant jobs', () => {
    const candidate = {
      skills: ['JavaScript', 'React Native', 'SQL'],
      experience_years: 2,
      education: 'B.Tech',
      expected_salary_min: 30000,
      preferred_job_categories: ['job'],
    };

    const devJob = DEMO_OPPORTUNITIES.find((j) => j.id === 'demo-job-1');
    const cncJob = DEMO_OPPORTUNITIES.find((j) => j.id === 'demo-job-3');

    const devScore = scoreOpportunityForCandidate(devJob, candidate, 2.5);
    const cncScore = scoreOpportunityForCandidate(cncJob, candidate, 85);

    expect(devScore.totalScore).toBeGreaterThan(cncScore.totalScore);
    expect(devScore.matchedSkills).toEqual(['JavaScript', 'React Native', 'SQL']);
    expect(devScore.missingSkills).toEqual([]);
  });

  it('filters and sorts opportunities by query, category, distance, salary, and sort order', () => {
    const enriched = enrichOpportunities(DEMO_OPPORTUNITIES, {
      latitude: 30.7333,
      longitude: 76.7794,
      candidateProfile: { skills: ['JavaScript', 'React Native'] },
    });

    const gigs = filterAndSortOpportunities(enriched, { category: 'gig' });
    expect(gigs).toHaveLength(1);
    expect(gigs[0].id).toBe('demo-gig-1');

    const byDistance = filterAndSortOpportunities(enriched, {
      maxDistanceKm: 15,
      sortBy: 'distance',
    });
    expect(byDistance.length).toBeGreaterThan(0);
    expect(byDistance[0].distanceKm).toBeLessThanOrEqual(
      byDistance[byDistance.length - 1].distanceKm
    );

    const searchSolar = filterAndSortOpportunities(enriched, { query: 'Solar' });
    expect(searchSolar.length).toBe(2);
  });
});

describe('Candidate Offline Persistence (SQLite Memory Fallback)', () => {
  beforeEach(() => {
    resetLocalMemoryCacheForTests();
  });

  it('toggles saved jobs and tracks recently viewed opportunities', async () => {
    const saved1 = await toggleSaveJob(null, 'demo-job-1', false);
    expect(saved1).toBe(true);
    expect(await fetchSavedJobIds(null)).toEqual(['demo-job-1']);

    await toggleSaveJob(null, 'demo-job-1', true);
    expect(await fetchSavedJobIds(null)).toEqual([]);

    await recordJobView(null, DEMO_OPPORTUNITIES[0]);
    const recent = await fetchRecentlyViewed();
    expect(recent).toHaveLength(1);
    expect(recent[0].id).toBe(DEMO_OPPORTUNITIES[0].id);
  });

  it('submits, prevents duplicate, and withdraws applications', async () => {
    const app = await submitJobApplication({
      candidateId: null,
      job: DEMO_OPPORTUNITIES[0],
      coverNote: 'Available immediately in Mohali.',
    });
    expect(app.status).toBe('submitted');

    await expect(
      submitJobApplication({ candidateId: null, job: DEMO_OPPORTUNITIES[0] })
    ).rejects.toThrow(/already applied/i);

    await withdrawApplication(null, app);
    const list = await fetchApplications(null);
    expect(list[0].status).toBe('withdrawn');
  });
});
