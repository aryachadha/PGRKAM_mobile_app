# GeoCareer AR – AI/ML Recommendation Service (Python / FastAPI)

Standalone Python FastAPI + Scikit-learn recommendation, offline evaluation, and regional demand analytics service for PGRKAM GeoCareer AR.

## Features
- **Trained Hybrid Model (`sklearn-logreg-hybrid-v1`):** `StandardScaler` + `LogisticRegression` pipeline combined with TF-IDF skill-title similarity (`TfidfVectorizer` + cosine similarity) and candidate/employer factor breakdowns.
- **Endpoints (`/api/v1`):**
  - `GET /api/v1/health` — Model readiness, feature vector list, and validation benchmark summary
  - `POST /api/v1/recommend` — Returns ranked opportunities with `totalScore`, `mlProbability`, `factorBreakdown`, and human-readable reasons
  - `POST /api/v1/evaluate` — Computes `Precision@K`, `Recall@K`, `NDCG@K`, `F1`, and `ROC-AUC`
  - `POST /api/v1/analytics/demand` — Aggregates top skills, cities, and categories
- **Mobile Offline Fallback:** When the mobile app runs in Expo Go offline or without `EXPO_PUBLIC_ML_SERVICE_URL` configured, it automatically falls back to `weighted-baseline-v1` without blocking UX.

## Local Setup & Commands

```bash
cd ml-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Run API server on port 8000
uvicorn app.main:app --reload --port 8000

# Run pytest suite
pytest -v
```
