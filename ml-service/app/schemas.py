from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class CandidateFeaturesInput(BaseModel):
    skills: List[str] = Field(default_factory=list)
    experience_years: float = 0.0
    education: Optional[str] = None
    expected_salary_min: Optional[float] = None
    preferred_categories: List[str] = Field(default_factory=lambda: ["job"])
    affinity_categories: Dict[str, int] = Field(default_factory=dict)
    affinity_skills: Dict[str, int] = Field(default_factory=dict)


class OpportunityInput(BaseModel):
    id: str
    title: str = ""
    category: str = "job"
    city: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    distanceKm: Optional[float] = None
    min_experience_years: float = 0.0
    salary_max: Optional[float] = None
    salary_period: Optional[str] = "month"
    education_required: Optional[str] = None


class RecommendRequest(BaseModel):
    candidate: CandidateFeaturesInput
    opportunities: List[OpportunityInput]
    weights: Optional[Dict[str, float]] = None
    top_k: int = Field(default=25, ge=1, le=100)


class FactorBreakdown(BaseModel):
    skill: int
    location: int
    experience: int
    education: int
    salary: int
    category: int


class RankedOpportunityOutput(BaseModel):
    id: str
    totalScore: int
    mlProbability: float
    matchedSkills: List[str]
    missingSkills: List[str]
    locationRelevance: str
    factorBreakdown: FactorBreakdown
    reasons: List[str]
    modelVersion: str


class RecommendResponse(BaseModel):
    modelVersion: str
    ranked: List[RankedOpportunityOutput]


class EvaluateSample(BaseModel):
    relevant: int = Field(..., ge=0, le=1)
    predicted_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    features: Optional[List[float]] = None


class EvaluateRequest(BaseModel):
    k: int = Field(default=5, ge=1, le=50)
    samples: Optional[List[EvaluateSample]] = None


class EvaluateResponse(BaseModel):
    modelVersion: str
    k: int
    sampleCount: int
    precisionAtK: float
    recallAtK: float
    ndcgAtK: float
    f1Score: float
    rocAuc: float
    isOfflineBenchmark: bool


class AnalyticsDemandRequest(BaseModel):
    opportunities: List[OpportunityInput] = Field(default_factory=list)
    applications: List[Dict[str, object]] = Field(default_factory=list)


class AnalyticsDemandResponse(BaseModel):
    topSkills: List[Dict[str, object]]
    cityDistribution: List[Dict[str, object]]
    categoryDistribution: List[Dict[str, object]]
    totalOpportunities: int
