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
