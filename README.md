# GeoCareer AR

**Location-Based Employment Discovery & Recruitment Platform** aligned with the **Punjab Ghar Ghar Rozgar and Karobar Mission (PGRKAM)**.

Built with **React Native, Expo SDK 58 (Expo Go), JavaScript (no TypeScript), Expo Router, Zustand, TanStack Query, `expo-sqlite`, Supabase PostgreSQL + RLS + Realtime, Node.js, and Python FastAPI + Scikit-learn**.

---

## Project Structure

- `src/app/` — Expo Router role-aware routes (`onboarding`, `(auth)`, `(candidate)`, `(employer)`, `(admin)`, `chat/[peerId]`)
- `src/components/` — 18 reusable native RN UI primitives (including memoized `JobCard` and `CandidateCard`) + `ErrorBoundary`
- `src/theme/` — Light & Dark mode tokens, gradients, Inter typography, spacing, and `ThemeProvider`
- `src/store/` — Persisted Zustand stores (`themeStore`, `onboardingStore`, `authStore`, `locationStore`, `notificationStore`)
- `src/services/` — Supabase client (`expo-secure-store`), auth/profile, jobs/candidate/employer/admin governance, real-time chat, notifications, analytics, and ML recommendation client with deterministic fallback
- `src/database/` — Persistent offline SQLite cache (`expo-sqlite`) for opportunities, saved jobs, applications, and recently viewed items
- `src/features/` — Domain modules (`auth`, `candidate`, `employer`, `admin`, `jobs`, `ar`, `maps`, `messaging`, `notifications`, `onboarding`)
- `ml-service/` — Standalone Python FastAPI + Scikit-learn (`LogisticRegression` + TF-IDF) ranking, evaluation, and demand analytics service
- `backend/` — Auxiliary Node.js orchestration gateway for ML proxy fallback and push dispatch
- `supabase/` — 7 PostgreSQL migrations (`0001`–`0007` with 21 normalized tables, RLS, Realtime, geospatial & admin RPCs) + Punjab seed (`seed.sql`)
- `docs/` — Architecture, ER Diagram & DB Schema, API Spec, Testing Strategy, Rubric Alignment, Setup Guide, and Presentation Playbook

## Quick Start

```bash
cp .env.example .env
npm install
npx expo start
```

Scan the QR code with **Expo Go** on Android or iOS. See [Setup Guide](docs/setup-guide.md) to optionally run `ml-service/` and `backend/` locally.

## Documentation

- [Architecture](docs/architecture.md)
- [Setup Guide](docs/setup-guide.md)
- [Database Schema & ER Diagram](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Testing Strategy](docs/testing.md)
- [Rubric Alignment (100%)](docs/rubric-alignment.md)
- [Presentation & Demo Playbook](docs/presentation-and-demo.md)
- [Phase Status Tracker](PHASE_STATUS.md)
