# GeoCareer AR – API Documentation

> **Status:** Architecture specification established in Phase 1. Endpoints will be activated in Phases 2–8.

## 1. Supabase Client & PostgreSQL RPCs (Primary Backend)
- Auth: `supabase.auth.signUp`, `signInWithPassword`, `signOut`, `resetPasswordForEmail`
- Geospatial RPC (Phase 4): `get_nearby_opportunities(lat, lng, radius_km, filters)`
- Realtime Channels (Phase 6): `candidate_availability` & `applications`

## 2. Node.js / Express Gateway (`backend/`)
Planned Base URL: `/api/v1`
- `GET /health` — Service health & Supabase connectivity check
- `POST /recommendations/proxy` — Validates user JWT and forwards feature vector to ML service
- `POST /notifications/dispatch` — Expo Push notification orchestration & deduplication

## 3. FastAPI ML Service (`ml-service/`)
Planned Base URL: `/api/v1`
- `GET /health` — Model readiness & version metadata
- `POST /recommend` — Returns ranked opportunities with explainable score factors (skill, location, experience, education, salary, category)
- `POST /evaluate` — Offline model evaluation metrics (Precision@K, NDCG, F1)
