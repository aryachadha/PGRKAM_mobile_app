import { computePersonalizedRecommendation } from './recommendationService';

const REQUEST_TIMEOUT_MS = 2500;

export function getMlServiceBaseUrl() {
  const direct = (process.env.EXPO_PUBLIC_ML_SERVICE_URL || '').trim();
  if (direct && !direct.includes('your-')) {
    return direct.replace(/\/+$/, '');
  }
  return null;
}

export function getGatewayProxyUrl() {
  const apiBase = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim();
  if (apiBase && !apiBase.includes('your-')) {
    return `${apiBase.replace(/\/+$/, '')}/recommendations/proxy`;
  }
  return null;
}

async function postJsonWithTimeout(url, body, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`ML HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ranks opportunities via the FastAPI Scikit-learn ML service (or Express proxy) when
 * configured and reachable, and falls back deterministically to `weighted-baseline-v1`
 * when offline or unconfigured.
 */
export async function rankOpportunitiesWithMlFallback({
  opportunities = [],
  candidateProfile,
  preferredCategories = ['job'],
  weights,
  affinity,
  mlUrlOverride = null,
}) {
  const baselineItems = opportunities.map((job) => {
    const rec = computePersonalizedRecommendation({
      job,
      candidateProfile,
      distanceKm: job.distanceKm,
      preferredCategories,
      weights,
      affinity,
    });
    return {
      ...job,
      matchPercentage: rec.totalScore,
      matchedSkills: rec.matchedSkills,
      missingSkills: rec.missingSkills,
      matchReasons: rec.reasons,
      locationRelevance: rec.locationRelevance,
      factorBreakdown: rec.factorBreakdown,
      modelVersion: rec.modelVersion,
      modelSource: 'local-baseline',
      mlProbability: null,
    };
  });

  const baseUrl = mlUrlOverride || getMlServiceBaseUrl();
  const proxyUrl = getGatewayProxyUrl();
  const endpoint = baseUrl ? `${baseUrl}/recommend` : proxyUrl;

  if (!endpoint || opportunities.length === 0) {
    return {
      items: [...baselineItems].sort((a, b) => (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0)),
      modelSource: 'local-baseline',
      modelVersion: 'weighted-baseline-v1',
      fallbackReason: endpoint ? 'empty-opportunities' : 'ml-endpoint-unconfigured',
    };
  }

  try {
    const payload = {
      candidate: {
        skills: candidateProfile?.skills || [],
        experience_years: Number(candidateProfile?.experience_years ?? 0),
        education: candidateProfile?.education || null,
        expected_salary_min: candidateProfile?.expected_salary_min || null,
        preferred_categories: preferredCategories,
        affinity_categories: affinity?.categoryCounts || {},
        affinity_skills: affinity?.skillCounts || {},
      },
      opportunities: opportunities.map((o) => ({
        id: o.id,
        title: o.title || '',
        category: o.category || 'job',
        city: o.city || null,
        skills: o.skills || [],
        distanceKm: typeof o.distanceKm === 'number' ? o.distanceKm : null,
        min_experience_years: Number(o.min_experience_years ?? 0),
        salary_max: o.salary_max || null,
        salary_period: o.salary_period || 'month',
      })),
      weights,
      top_k: opportunities.length,
    };

    const mlResult = await postJsonWithTimeout(endpoint, payload);
    if (!Array.isArray(mlResult?.ranked) || mlResult.ranked.length === 0) {
      throw new Error('Malformed ML ranking payload');
    }

    const byId = new Map(mlResult.ranked.map((r) => [r.id, r]));
    const merged = baselineItems
      .map((item) => {
        const mlItem = byId.get(item.id);
        if (!mlItem) return item;
        return {
          ...item,
          matchPercentage: mlItem.totalScore ?? item.matchPercentage,
          mlProbability: mlItem.mlProbability ?? null,
          matchedSkills: mlItem.matchedSkills ?? item.matchedSkills,
          missingSkills: mlItem.missingSkills ?? item.missingSkills,
          locationRelevance: mlItem.locationRelevance ?? item.locationRelevance,
          factorBreakdown: mlItem.factorBreakdown ?? item.factorBreakdown,
          matchReasons: mlItem.reasons ?? item.matchReasons,
          modelVersion: mlItem.modelVersion || mlResult.modelVersion || 'sklearn-logreg-hybrid-v1',
          modelSource: 'ml-service',
        };
      })
      .sort((a, b) => (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0));

    return {
      items: merged,
      modelSource: 'ml-service',
      modelVersion: mlResult.modelVersion || 'sklearn-logreg-hybrid-v1',
      fallbackReason: null,
    };
  } catch (err) {
    return {
      items: [...baselineItems].sort((a, b) => (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0)),
      modelSource: 'local-baseline',
      modelVersion: 'weighted-baseline-v1',
      fallbackReason: err?.message || 'ml-service-unreachable',
    };
  }
}

/**
 * Queries FastAPI /evaluate for model benchmark metrics (`Precision@K`, `NDCG@K`, `F1`, `ROC-AUC`),
 * returning explicit offline-mode status if the ML server is unavailable.
 */
export async function fetchMlEvaluationMetrics({ k = 5, mlUrlOverride = null } = {}) {
  const baseUrl = mlUrlOverride || getMlServiceBaseUrl();
  if (!baseUrl) {
    return {
      isLiveMlService: false,
      modelVersion: 'weighted-baseline-v1',
      k,
      precisionAtK: null,
      recallAtK: null,
      ndcgAtK: null,
      f1Score: null,
      rocAuc: null,
      sampleCount: 0,
      statusMessage: 'ML endpoint unconfigured — mobile client using weighted-baseline-v1 locally.',
    };
  }

  try {
    const data = await postJsonWithTimeout(`${baseUrl}/evaluate`, { k });
    return {
      isLiveMlService: true,
      modelVersion: data.modelVersion || 'sklearn-logreg-hybrid-v1',
      k: data.k ?? k,
      precisionAtK: data.precisionAtK ?? null,
      recallAtK: data.recallAtK ?? null,
      ndcgAtK: data.ndcgAtK ?? null,
      f1Score: data.f1Score ?? null,
      rocAuc: data.rocAuc ?? null,
      sampleCount: data.sampleCount ?? 0,
      statusMessage: `Connected to ${data.modelVersion || 'sklearn-logreg-hybrid-v1'} (${data.sampleCount ?? 0} validation samples).`,
    };
  } catch (err) {
    return {
      isLiveMlService: false,
      modelVersion: 'weighted-baseline-v1',
      k,
      precisionAtK: null,
      recallAtK: null,
      ndcgAtK: null,
      f1Score: null,
      rocAuc: null,
      sampleCount: 0,
      statusMessage: `ML server unreachable (${err?.message || 'offline'}) — deterministic local baseline active.`,
    };
  }
}
