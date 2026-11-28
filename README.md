# GeoCareer AR

**Location-Based Employment Discovery & Recruitment Platform** aligned with the **Punjab Ghar Ghar Rozgar and Karobar Mission (PGRKAM)**.

Built with **React Native, Expo SDK 58 (Expo Go), JavaScript (no TypeScript), Expo Router, Zustand, TanStack Query, Supabase, and Python FastAPI**.

---

## Project Structure

- `src/app/` — Expo Router role-aware routes (`onboarding`, `(auth)`, `(candidate)`, `(employer)`, `(admin)`)
- `src/components/` — 18 reusable design system primitives (`AppButton`, `AppInput`, `AppCard`, `AppHeader`, `BottomNavigation`, `JobCard`, `CandidateCard`, `LocationBadge`, `SkillChip`, `NotificationCard`, `EmptyState`, `LoadingState`, `ErrorState`, `FilterBottomSheet`, `CustomModal`, `MapMarker`, `ARJobMarker`, `StatusBadge`) + `ErrorBoundary`
- `src/theme/` — Light & Dark mode tokens, gradients, Inter typography, spacing, and `ThemeProvider`
- `src/store/` — Persisted Zustand stores for theme preference, onboarding state, and runtime auth shell
- `src/services/` — Supabase client (`expo-secure-store` adapter), auth/profile services, jobs discovery & candidate persistence services, and TanStack `QueryClient`
- `src/database/` — Persistent local SQLite cache (`expo-sqlite`) for opportunities, saved jobs, applications, and recently viewed items
- `src/features/` — Domain-separated modules (`auth`, `candidate`, `employer`, `admin`, `jobs`, `ar`, `maps`, `notifications`, `recommendations`, `onboarding`)
- `backend/` — Auxiliary Node.js / Express service directory (Phases 6–8)
- `ml-service/` — Standalone Python FastAPI + Scikit-learn ML recommendation service (Phase 8)
- `supabase/` — PostgreSQL migrations (`0001`–`0005` with 19 normalized tables, RLS & geospatial RPC) and Punjab demo seed (`seed.sql`)
- `docs/` — Architecture, database schema, API specification, testing strategy, and setup guide

## Quick Start

```bash
cp .env.example .env
npm install
npx expo start
```

Scan the QR code with **Expo Go** on Android or iOS.

## Verification Scripts

```bash
npm test          # Run Jest & React Native Testing Library suite
npm run lint      # Run ESLint across JS source files
npm run format:check
```

## Documentation

- [Architecture](docs/architecture.md)
- [Setup Guide](docs/setup-guide.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Testing Strategy](docs/testing.md)
- [Phase Status](PHASE_STATUS.md)
