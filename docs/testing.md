# GeoCareer AR – Testing Strategy & Evidence

## Test Pyramid
1. **Unit Tests (`__tests__/unit/`)** — Pure utilities, Zod schemas, auth guards, store persistence, profile completion scoring.
2. **Component Tests (`__tests__/components/`)** — Reusable design system components and Auth screens rendered with `ThemeProvider` & `QueryClientProvider` via `@testing-library/react-native`.
3. **Integration & Navigation Tests (`__tests__/integration/`)** — Store persistence, onboarding flow, and role-aware navigation transitions.

## Running Tests
```bash
npm test
```

## Phase 1 & Phase 2 Test Coverage
- Theme & design token consistency (Light/Dark)
- Reusable component rendering & interactions (`AppButton`, `AppInput`, `JobCard`, `StatusBadge`, `EmptyState`, `ErrorState`, `CandidateCard`, `ARJobMarker`)
- Zustand store state transitions (theme toggle, role selection, onboarding completion, session clearing)
- Phase 2 Zod validation (`loginSchema`, `registerSchema`, `forgotPasswordSchema`, `candidateOnboardingSchema`, `employerOnboardingSchema`), text sanitization, completion scoring, unconfigured Supabase guards, and form error rendering on `LoginScreen`, `RegisterScreen`, `ForgotPasswordScreen`, and `VerifyEmailScreen`
- Phase 3 Haversine distance & bearing math, weighted baseline skill scoring, multi-criteria filtering/sorting, SQLite offline persistence (saved jobs, recently viewed, duplicate application guard, withdraw), and Candidate Home / Explore / Saved screen rendering
- Phase 4 Foreground GPS permission & reverse geocoding (`expo-location`), denied permission fallback, Punjab city search, persisted `locationStore` consent & radius, `OpportunityMapView` marker preview, `LocationSelectorSheet`, and List/Map view switching in `ExploreJobsScreen`
- Phase 5 AR bearing/FOV projection math (`arMath.js`), 0/360 North circular smoothing, magnetometer azimuth conversion, and `ARCameraScreen` permission denial/revocation recovery, live compass HUD rotation, marker tap detail sheet, and quick apply
- Phase 6 Employer job listing Zod schema & CRUD (`upsertEmployerJob`, pause/delete), privacy-safe consented candidate discovery (`discoverNearbyCandidates`, no email/phone exposure), `EmployerDashboardScreen`, `EmployerJobsScreen`, `DiscoverCandidatesScreen` List/Map toggle, and `ChatScreen` `sending -> failed -> tap to retry -> delivered` lifecycle
- Phase 7 Quiet hours evaluation, notification permission handling, active-screen alert suppression, duplicate prevention, deep-link tap navigation, nearby/deadline alert dispatching, explainable weighted recommendations with interaction affinity, and `NotificationCenterModal` Inbox & Preferences tabs
- Phase 8 Remote ML ranking vs deterministic `weighted-baseline-v1` fallback (`mlService.js`), `Precision@K` / `NDCG@K` / `F1` / `ROC-AUC` evaluation parsing, employer conversion/funnel/skill-demand/regional aggregation (`analyticsService.js`), `EmployerAnalyticsScreen` charts & `ErrorState` retry, FastAPI `pytest` (`ml-service/tests/test_ml_service.py`), and Node gateway tests (`backend/tests/server.test.js`)
- Phase 9 Admin governance schemas (`verificationReviewSchema`, `missionProgramSchema`), verification approval/rejection & audit trail logging (`adminService.js`), listing suspend/reactivate & PGRKAM program creation, mission analytics distributions, and `AdminDashboardScreen`, `AdminVerificationsScreen`, `AdminModerationScreen`, and `AdminAnalyticsScreen` (`ErrorState` retry) component tests
- Phase 10 Cross-role E2E & security suite (`__tests__/integration/endToEndAndSecurity.test.js` verifying JS-only source, zero secrets/web DOM patterns, SQL RLS & admin checks, candidate privacy boundaries, SQLite offline persistence, ML fallback, and admin verification), plus `__tests__/unit/persistenceAndSecurityHardening.test.js` (AsyncStorage Employer/Admin/Filter persistence, offline sync queue, XSS sanitization, error normalization, GPS services-disabled handling)
