/**
 * Feature domain module registry (Phase 1 foundation).
 * Domain services, hooks, and feature-specific screens expand across Phases 2-9.
 */
export const FEATURE_MODULES = {
  auth: 'Phase 2: Supabase Auth, registration, login & role onboarding',
  candidate: 'Phase 3: Candidate dashboard, saved jobs, applications & profile',
  jobs: 'Phase 3: Job discovery, search, filters & details',
  maps: 'Phase 4: GPS tracking & react-native-maps discovery',
  ar: 'Phase 5: Camera + Compass + Bearing geospatial AR overlays',
  employer: 'Phase 6: Employer dashboard, job CRUD & candidate discovery',
  notifications: 'Phase 7: Local & Expo Push notification center & preferences',
  recommendations: 'Phase 7-8: Explainable weighted & FastAPI ML recommendations',
  admin: 'Phase 9: Employer verification, moderation & mission analytics',
};
