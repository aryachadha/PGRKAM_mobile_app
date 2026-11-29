# GeoCareer AR – Auxiliary Backend Gateway (Node.js)

Lightweight Node.js orchestration service complementing Supabase (which remains primary for Auth, PostgreSQL, Storage, RLS, and Realtime).

## Endpoints (`/api/v1`)
- `GET /api/v1/health` — Gateway health & ML upstream configuration status
- `POST /api/v1/recommendations/proxy` — Forwards ranking requests to `ML_SERVICE_URL` (`ml-service`) with automatic deterministic baseline fallback
- `POST /api/v1/notifications/dispatch` — Validates & queues push dispatch metadata

## Commands

```bash
cd backend
npm start
npm test
```
