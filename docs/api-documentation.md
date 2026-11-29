# GeoCareer AR – API Documentation

> **Status:** Architecture specification established in Phase 1 and implemented through Phase 8.

## 1. Supabase Client & PostgreSQL RPCs (Primary Backend)
- Auth: `supabase.auth.signUp`, `signInWithPassword`, `signOut`, `resetPasswordForEmail`
- Geospatial RPC (Phase 4 & 6): `get_nearby_opportunities(lat, lng, radius_km, filters)` & `get_nearby_consented_candidates`
- Realtime Channels (Phase 6): `candidate_availability`, `applications`, & `messages`

## 2. Node.js Backend Gateway (`backend/`)
Base URL: `/api/v1` (implemented in `backend/src/server.js`)
- `GET /api/v1/health` — Service health & ML upstream status
- `POST /api/v1/recommendations/proxy` — Forwards ranking requests to FastAPI ML service with automatic baseline fallback
- `POST /api/v1/notifications/dispatch` — Push notification dispatch validation & queueing

## 3. FastAPI ML Service (`ml-service/`)
Base URL: `/api/v1` (implemented in `ml-service/app/main.py`)
- `GET /api/v1/health` — Model readiness, feature names, and validation benchmark summary
- `POST /api/v1/recommend` — Returns ranked opportunities (`sklearn-logreg-hybrid-v1`) with `mlProbability` and explainable `factorBreakdown`
- `POST /api/v1/evaluate` — Offline model evaluation metrics (`Precision@K`, `Recall@K`, `NDCG@K`, `F1`, `ROC-AUC`)
- `POST /api/v1/analytics/demand` — Top skill demand, city distribution, and category distribution
