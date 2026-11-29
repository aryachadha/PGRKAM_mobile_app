import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';
import { computeEmployerAnalytics } from '../../src/services/analyticsService';
import {
  fetchMlEvaluationMetrics,
  rankOpportunitiesWithMlFallback,
} from '../../src/services/mlService';

describe('Phase 8 ML Service Client & Employer Analytics', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('uses remote ML service ranking when endpoint succeeds', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        modelVersion: 'sklearn-logreg-hybrid-v1',
        ranked: [
          {
            id: DEMO_OPPORTUNITIES[1].id,
            totalScore: 96,
            mlProbability: 0.9412,
            matchedSkills: ['Solar PV Installation'],
            missingSkills: [],
            locationRelevance: 'Very close (< 3 km)',
            factorBreakdown: {
              skill: 35,
              location: 25,
              experience: 15,
              education: 10,
              salary: 8,
              category: 3,
            },
            reasons: ['Scikit-learn confidence 94%'],
            modelVersion: 'sklearn-logreg-hybrid-v1',
          },
        ],
      }),
    });

    const result = await rankOpportunitiesWithMlFallback({
      opportunities: DEMO_OPPORTUNITIES.slice(0, 2),
      candidateProfile: { skills: ['Solar PV Installation'], experience_years: 2 },
      mlUrlOverride: 'http://localhost:8000/api/v1',
    });

    expect(result.modelSource).toBe('ml-service');
    expect(result.modelVersion).toBe('sklearn-logreg-hybrid-v1');
    expect(result.items[0].id).toBe(DEMO_OPPORTUNITIES[1].id);
    expect(result.items[0].mlProbability).toBe(0.9412);
  });

  it('falls back deterministically to weighted-baseline-v1 when ML endpoint fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network offline'));

    const result = await rankOpportunitiesWithMlFallback({
      opportunities: DEMO_OPPORTUNITIES.slice(0, 2),
      candidateProfile: { skills: ['React Native', 'JavaScript'], experience_years: 2 },
      mlUrlOverride: 'http://localhost:8000/api/v1',
    });

    expect(result.modelSource).toBe('local-baseline');
    expect(result.modelVersion).toBe('weighted-baseline-v1');
    expect(result.fallbackReason).toBe('Network offline');
    expect(result.items.length).toBe(2);
    expect(result.items[0].matchPercentage).toBeGreaterThanOrEqual(result.items[1].matchPercentage);
  });

  it('parses ML /evaluate benchmark metrics and reports offline cleanly when unreachable', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        modelVersion: 'sklearn-logreg-hybrid-v1',
        k: 5,
        precisionAtK: 0.9,
        recallAtK: 0.85,
        ndcgAtK: 0.93,
        f1Score: 0.88,
        rocAuc: 0.96,
        sampleCount: 120,
      }),
    });

    const live = await fetchMlEvaluationMetrics({
      k: 5,
      mlUrlOverride: 'http://localhost:8000/api/v1',
    });
    expect(live.isLiveMlService).toBe(true);
    expect(live.precisionAtK).toBe(0.9);
    expect(live.ndcgAtK).toBe(0.93);

    const offline = await fetchMlEvaluationMetrics({ k: 5, mlUrlOverride: null });
    expect(offline.isLiveMlService).toBe(false);
    expect(offline.modelVersion).toBe('weighted-baseline-v1');
  });

  it('computes conversion rates, funnel breakdown, top skills, and regional trends', () => {
    const analytics = computeEmployerAnalytics({
      jobs: [
        {
          id: 'j1',
          city: 'Mohali (SAS Nagar)',
          vacancies: 3,
          is_active: true,
          skills: ['React Native', 'SQL'],
        },
        { id: 'j2', city: 'Ludhiana', vacancies: 2, is_active: true, skills: ['React Native'] },
      ],
      applications: [
        { id: 'a1', status: 'shortlisted', match_score: 90 },
        { id: 'a2', status: 'submitted', match_score: 70 },
        { id: 'a3', status: 'hired', match_score: 95 },
        { id: 'a4', status: 'rejected', match_score: 55 },
      ],
      candidates: [
        {
          candidate_id: 'c1',
          coarse_city: 'Mohali (SAS Nagar)',
          availability_status: 'available',
          skills: ['React Native'],
        },
        {
          candidate_id: 'c2',
          coarse_city: 'Mohali (SAS Nagar)',
          availability_status: 'available',
          skills: ['SQL'],
        },
        {
          candidate_id: 'c3',
          coarse_city: 'Ludhiana',
          availability_status: 'open_to_offers',
          skills: ['CNC'],
        },
      ],
    });

    expect(analytics.kpis.totalVacancies).toBe(5);
    expect(analytics.kpis.totalApplications).toBe(4);
    expect(analytics.kpis.conversionRate).toBe(50);
    expect(analytics.kpis.avgMatchScore).toBe(78);
    expect(analytics.topSkills[0].skill).toBe('React Native');
    expect(analytics.topSkills[0].demandCount).toBe(2);
    expect(analytics.topSkills[0].supplyCount).toBe(1);
    expect(analytics.regionalTrends[0].city).toBe('Mohali (SAS Nagar)');
  });
});
