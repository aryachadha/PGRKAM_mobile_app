from __future__ import annotations

import math
from typing import Dict, List, Optional, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, roc_auc_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from .schemas import (
    CandidateFeaturesInput,
    EvaluateSample,
    FactorBreakdown,
    OpportunityInput,
    RankedOpportunityOutput,
)

MODEL_VERSION = "sklearn-logreg-hybrid-v1"

FEATURE_NAMES = [
    "skill_overlap_ratio",
    "tfidf_skill_similarity",
    "location_proximity",
    "experience_fit",
    "education_fit",
    "salary_fit",
    "category_preference",
]

DEFAULT_WEIGHTS = {
    "skill": 0.35,
    "location": 0.25,
    "experience": 0.15,
    "education": 0.10,
    "salary": 0.08,
    "category": 0.07,
}


def _generate_training_dataset(seed: int = 42, n_samples: int = 480) -> Tuple[np.ndarray, np.ndarray]:
    """Generates a reproducible Punjab employment feature matrix for Scikit-learn training."""
    rng = np.random.default_rng(seed)
    skill = rng.uniform(0.0, 1.0, n_samples)
    tfidf = np.clip(skill * 0.78 + rng.normal(0.1, 0.12, n_samples), 0.0, 1.0)
    location = rng.uniform(0.15, 1.0, n_samples)
    exp = rng.uniform(0.25, 1.0, n_samples)
    edu = rng.choice([0.5, 0.8, 1.0], size=n_samples, p=[0.2, 0.3, 0.5])
    salary = rng.uniform(0.25, 1.0, n_samples)
    category = rng.choice([0.35, 0.8, 1.0], size=n_samples, p=[0.25, 0.25, 0.5])

    X = np.column_stack([skill, tfidf, location, exp, edu, salary, category])

    # Domain logit separating strong Punjab opportunity fits from weak fits
    logit = (
        4.2 * skill
        + 1.4 * tfidf
        + 2.6 * location
        + 1.5 * exp
        + 0.9 * edu
        + 1.1 * salary
        + 1.0 * category
        - 6.7
        + rng.normal(0.0, 0.35, n_samples)
    )
    y = (logit >= 0.0).astype(int)
    return X, y


def compute_location_factor(distance_km: Optional[float]) -> Tuple[float, str]:
    if distance_km is None:
        return 0.5, "Moderate proximity"
    if distance_km <= 3:
        return 1.0, "Very close (< 3 km)"
    if distance_km <= 10:
        return 0.85, "Nearby (< 10 km)"
    if distance_km <= 25:
        return 0.65, "Within district radius"
    if distance_km <= 60:
        return 0.4, "Regional hub"
    return 0.2, "Other Punjab city"


def compute_ranking_metrics(y_true: List[int], y_scores: List[float], k: int = 5) -> Dict[str, float]:
    if not y_true or len(y_true) != len(y_scores):
        return {
            "precision_at_k": 0.0,
            "recall_at_k": 0.0,
            "ndcg_at_k": 0.0,
            "f1_score": 0.0,
            "roc_auc": 0.5,
        }

    paired = sorted(zip(y_scores, y_true), key=lambda pair: pair[0], reverse=True)
    effective_k = min(k, len(paired))
    top_k = paired[:effective_k]

    hits_at_k = sum(rel for _, rel in top_k)
    total_relevant = sum(y_true)

    precision_at_k = hits_at_k / effective_k if effective_k > 0 else 0.0
    recall_at_k = hits_at_k / total_relevant if total_relevant > 0 else 0.0

    dcg = sum(
        (rel / math.log2(idx + 2))
        for idx, (_, rel) in enumerate(top_k)
    )
    ideal_rels = sorted(y_true, reverse=True)[:effective_k]
    idcg = sum(
        (rel / math.log2(idx + 2))
        for idx, rel in enumerate(ideal_rels)
    )
    ndcg_at_k = (dcg / idcg) if idcg > 0 else 0.0

    y_pred = [1 if s >= 0.5 else 0 for s in y_scores]
    f1 = float(f1_score(y_true, y_pred, zero_division=0))

    unique_labels = set(y_true)
    if len(unique_labels) > 1:
        auc = float(roc_auc_score(y_true, y_scores))
    else:
        auc = 1.0 if next(iter(unique_labels)) == 1 else 0.5

    return {
        "precision_at_k": round(precision_at_k, 4),
        "recall_at_k": round(recall_at_k, 4),
        "ndcg_at_k": round(ndcg_at_k, 4),
        "f1_score": round(f1, 4),
        "roc_auc": round(auc, 4),
    }


class GeoCareerRecommender:
    """Scikit-learn logistic-regression + TF-IDF hybrid opportunity ranker."""

    def __init__(self) -> None:
        X, y = _generate_training_dataset()
        X_train, X_val, y_train, y_val = train_test_split(
            X, y, test_size=0.25, random_state=42, stratify=y
        )
        self.pipeline = Pipeline(
            [
                ("scaler", StandardScaler()),
                ("clf", LogisticRegression(max_iter=500, random_state=42)),
            ]
        )
        self.pipeline.fit(X_train, y_train)
        self.X_val = X_val
        self.y_val = y_val

        val_probs = self.pipeline.predict_proba(X_val)[:, 1].tolist()
        self.baseline_eval = compute_ranking_metrics(y_val.tolist(), val_probs, k=5)
        self.val_size = int(len(y_val))

    def _tfidf_similarity(self, cand_skills: List[str], job_skills: List[str], job_title: str) -> float:
        cand_doc = " ".join(cand_skills).strip()
        job_doc = " ".join([job_title] + job_skills).strip()
        if not cand_doc or not job_doc:
            return 0.0
        vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
        try:
            mat = vectorizer.fit_transform([cand_doc, job_doc])
            sim = float(cosine_similarity(mat[0:1], mat[1:2])[0][0])
            return max(0.0, min(1.0, sim))
        except ValueError:
            return 0.0

    def rank(
        self,
        candidate: CandidateFeaturesInput,
        opportunities: List[OpportunityInput],
        weights: Optional[Dict[str, float]] = None,
        top_k: int = 25,
    ) -> List[RankedOpportunityOutput]:
        if not opportunities:
            return []

        merged_weights = {**DEFAULT_WEIGHTS, **(weights or {})}
        total_w = sum(max(0.0, float(v)) for v in merged_weights.values()) or 1.0
        norm_w = {k: max(0.0, float(v)) / total_w for k, v in merged_weights.items()}

        cand_skills = candidate.skills or []
        cand_set = {s.lower() for s in cand_skills}

        feature_rows: List[List[float]] = []
        raw_meta: List[Dict[str, object]] = []

        for opp in opportunities:
            job_skills = opp.skills or []
            matched = [s for s in job_skills if s.lower() in cand_set]
            missing = [s for s in job_skills if s.lower() not in cand_set]

            skill_factor = (len(matched) / len(job_skills)) if job_skills else 0.6
            tfidf_sim = self._tfidf_similarity(cand_skills, job_skills, opp.title)
            location_factor, location_rel = compute_location_factor(opp.distanceKm)

            cand_exp = float(candidate.experience_years or 0.0)
            min_exp = float(opp.min_experience_years or 0.0)
            exp_factor = 1.0 if cand_exp >= min_exp else max(0.25, 1.0 - (min_exp - cand_exp) * 0.25)

            edu_factor = 1.0 if candidate.education else 0.5

            salary_factor = 0.7
            if candidate.expected_salary_min and opp.salary_max:
                monthly = opp.salary_max * 26 if opp.salary_period == "day" else opp.salary_max
                salary_factor = 1.0 if monthly >= candidate.expected_salary_min else 0.3

            cat_hist = int(candidate.affinity_categories.get(opp.category, 0) or 0)
            if opp.category in (candidate.preferred_categories or []):
                cat_factor = 1.0
            elif cat_hist > 0:
                cat_factor = 0.8
            else:
                cat_factor = 0.35

            feature_rows.append(
                [skill_factor, tfidf_sim, location_factor, exp_factor, edu_factor, salary_factor, cat_factor]
            )
            raw_meta.append(
                {
                    "opp": opp,
                    "matched": matched,
                    "missing": missing,
                    "location_rel": location_rel,
                    "skill_factor": skill_factor,
                    "tfidf_sim": tfidf_sim,
                    "location_factor": location_factor,
                    "exp_factor": exp_factor,
                    "edu_factor": edu_factor,
                    "salary_factor": salary_factor,
                    "cat_factor": cat_factor,
                    "cat_hist": cat_hist,
                }
            )

        probs = self.pipeline.predict_proba(np.array(feature_rows))[:, 1]
        outputs: List[RankedOpportunityOutput] = []

        for prob, meta in zip(probs, raw_meta):
            opp = meta["opp"]
            weighted_component = (
                meta["skill_factor"] * norm_w["skill"]
                + meta["location_factor"] * norm_w["location"]
                + meta["exp_factor"] * norm_w["experience"]
                + meta["edu_factor"] * norm_w["education"]
                + meta["salary_factor"] * norm_w["salary"]
                + meta["cat_factor"] * norm_w["category"]
            )
            # Blend trained logistic probability with user-configured feature weights
            blended_score = int(round(max(0.0, min(100.0, (0.65 * float(prob) + 0.35 * weighted_component) * 100))))

            breakdown = FactorBreakdown(
                skill=int(round(meta["skill_factor"] * norm_w["skill"] * 100)),
                location=int(round(meta["location_factor"] * norm_w["location"] * 100)),
                experience=int(round(meta["exp_factor"] * norm_w["experience"] * 100)),
                education=int(round(meta["edu_factor"] * norm_w["education"] * 100)),
                salary=int(round(meta["salary_factor"] * norm_w["salary"] * 100)),
                category=int(round(meta["cat_factor"] * norm_w["category"] * 100)),
            )

            reasons: List[str] = []
            if meta["matched"]:
                reasons.append(f"Matches {len(meta['matched'])}/{len(opp.skills or [])} required skills")
            if opp.distanceKm is not None and opp.distanceKm <= 15:
                reasons.append(f"{meta['location_rel']} ({opp.distanceKm:.1f} km)")
            if float(candidate.experience_years or 0.0) >= float(opp.min_experience_years or 0.0):
                reasons.append("Meets experience criteria")
            if meta["tfidf_sim"] >= 0.25:
                reasons.append(f"High semantic skill similarity ({int(round(meta['tfidf_sim'] * 100))}%)")
            reasons.append(f"Scikit-learn confidence {int(round(float(prob) * 100))}%")

            outputs.append(
                RankedOpportunityOutput(
                    id=opp.id,
                    totalScore=blended_score,
                    mlProbability=round(float(prob), 4),
                    matchedSkills=meta["matched"],
                    missingSkills=meta["missing"],
                    locationRelevance=meta["location_rel"],
                    factorBreakdown=breakdown,
                    reasons=reasons,
                    modelVersion=MODEL_VERSION,
                )
            )

        outputs.sort(key=lambda item: item.totalScore, reverse=True)
        return outputs[:top_k]

    def evaluate(self, k: int = 5, samples: Optional[List[EvaluateSample]] = None) -> Dict[str, object]:
        if not samples:
            val_probs = self.pipeline.predict_proba(self.X_val)[:, 1].tolist()
            metrics = compute_ranking_metrics(self.y_val.tolist(), val_probs, k=k)
            return {
                **metrics,
                "k": k,
                "sample_count": self.val_size,
                "is_offline_benchmark": True,
            }

        y_true = [s.relevant for s in samples]
        y_scores: List[float] = []
        for s in samples:
            if s.predicted_score is not None:
                y_scores.append(float(s.predicted_score))
            elif s.features and len(s.features) == len(FEATURE_NAMES):
                prob = float(self.pipeline.predict_proba(np.array([s.features]))[0][1])
                y_scores.append(prob)
            else:
                y_scores.append(0.5)

        metrics = compute_ranking_metrics(y_true, y_scores, k=k)
        return {
            **metrics,
            "k": k,
            "sample_count": len(samples),
            "is_offline_benchmark": False,
        }


recommender = GeoCareerRecommender()
