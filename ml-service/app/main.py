from collections import Counter
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .model import FEATURE_NAMES, MODEL_VERSION, recommender
from .schemas import (
    AnalyticsDemandRequest,
    AnalyticsDemandResponse,
    EvaluateRequest,
    EvaluateResponse,
    RecommendRequest,
    RecommendResponse,
)

app = FastAPI(
    title="GeoCareer AR ML Recommendation Service",
    version="1.0.0",
    description="Scikit-learn candidate-opportunity ranking & evaluation service for PGRKAM GeoCareer AR.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "modelVersion": MODEL_VERSION,
        "features": FEATURE_NAMES,
        "validationMetrics": recommender.baseline_eval,
        "validationSamples": recommender.val_size,
    }


@app.post("/api/v1/recommend", response_model=RecommendResponse)
def recommend(payload: RecommendRequest):
    ranked = recommender.rank(
        candidate=payload.candidate,
        opportunities=payload.opportunities,
        weights=payload.weights,
        top_k=payload.top_k,
    )
    return RecommendResponse(modelVersion=MODEL_VERSION, ranked=ranked)


@app.post("/api/v1/evaluate", response_model=EvaluateResponse)
def evaluate(payload: EvaluateRequest):
    result = recommender.evaluate(k=payload.k, samples=payload.samples)
    return EvaluateResponse(
        modelVersion=MODEL_VERSION,
        k=int(result["k"]),
        sampleCount=int(result["sample_count"]),
        precisionAtK=float(result["precision_at_k"]),
        recallAtK=float(result["recall_at_k"]),
        ndcgAtK=float(result["ndcg_at_k"]),
        f1Score=float(result["f1_score"]),
        rocAuc=float(result["roc_auc"]),
        isOfflineBenchmark=bool(result["is_offline_benchmark"]),
    )


@app.post("/api/v1/analytics/demand", response_model=AnalyticsDemandResponse)
def analytics_demand(payload: AnalyticsDemandRequest):
    skill_counts = Counter()
    city_counts = Counter()
    category_counts = Counter()

    for opp in payload.opportunities:
        for skill in opp.skills or []:
            skill_counts[skill] += 1
        city_counts[opp.city or "Punjab Hub"] += 1
        category_counts[opp.category or "job"] += 1

    return AnalyticsDemandResponse(
        topSkills=[{"skill": k, "count": v} for k, v in skill_counts.most_common(8)],
        cityDistribution=[{"city": k, "count": v} for k, v in city_counts.most_common(6)],
        categoryDistribution=[{"category": k, "count": v} for k, v in category_counts.most_common(6)],
        totalOpportunities=len(payload.opportunities),
    )
