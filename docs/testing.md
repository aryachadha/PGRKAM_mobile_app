# GeoCareer AR – Testing Strategy & Evidence

## Test Pyramid
1. **Unit Tests (`__tests__/unit/`)** — Pure utilities, Zod schemas, geo calculations, recommendation weights.
2. **Component Tests (`__tests__/components/`)** — Reusable design system components rendered with `ThemeProvider` via `@testing-library/react-native`.
3. **Integration & Navigation Tests (`__tests__/integration/`)** — Store persistence, onboarding flow, and role-aware navigation transitions.

## Running Tests
```bash
npm test
```

## Phase 1 Test Coverage
- Theme & design token consistency (Light/Dark)
- Reusable component rendering & interactions (`AppButton`, `AppInput`, `JobCard`, `StatusBadge`, `EmptyState`)
- Zustand store state transitions (theme toggle, role selection, onboarding completion)
