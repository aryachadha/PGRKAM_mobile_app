import fs from 'node:fs';
import path from 'node:path';
import { getHomeRouteForRole } from '../../src/navigation/routes';
import { USER_ROLES } from '../../src/constants';
import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';
import { discoverNearbyCandidates } from '../../src/services/employerService';
import { rankOpportunitiesWithMlFallback } from '../../src/services/mlService';
import {
  resetAdminDemoStateForTests,
  reviewEmployerVerification,
  fetchEmployerVerifications,
} from '../../src/services/adminService';
import {
  setSavedJobLocally,
  getSavedJobIdsLocally,
  resetLocalMemoryCacheForTests,
} from '../../src/database';

const ROOT_DIR = path.resolve(__dirname, '../..');

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe('Phase 10 End-to-End Rubric, Security & Hygiene Verification', () => {
  beforeEach(async () => {
    resetLocalMemoryCacheForTests();
    resetAdminDemoStateForTests();
  });

  it('enforces strict JavaScript-only codebase, zero web DOM usage, and zero client secrets', () => {
    const srcFiles = walkFiles(path.join(ROOT_DIR, 'src'));
    const tsFiles = srcFiles.filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
    expect(tsFiles).toEqual([]);

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
      expect(content).not.toMatch(/document\.querySelector|window\.localStorage/);
    }
  });

  it('enforces RLS and admin checks across Supabase SQL migrations', () => {
    const rlsSql = fs.readFileSync(
      path.join(ROOT_DIR, 'supabase/migrations/0004_rls_policies.sql'),
      'utf8'
    );
    const adminSql = fs.readFileSync(
      path.join(ROOT_DIR, 'supabase/migrations/0007_admin_moderation_audit.sql'),
      'utf8'
    );

    expect(rlsSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(rlsSql).toContain('public.is_admin()');
    expect(adminSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(adminSql).toContain('IF NOT public.is_admin()');
  });

  it('protects candidate privacy (no email/phone or exact coords leaked) during employer matching', async () => {
    const candidates = await discoverNearbyCandidates({
      job: DEMO_OPPORTUNITIES[0],
      radiusKm: 50,
      requiredSkills: [],
      minExperience: 0,
      educationFilter: 'all',
    });

    expect(candidates.length).toBeGreaterThan(0);
    for (const cand of candidates) {
      expect(cand.email).toBeUndefined();
      expect(cand.phone).toBeUndefined();
      expect(cand.latitude).toBeUndefined();
      expect(cand.longitude).toBeUndefined();
      expect(cand.hasConsent).toBe(true);
    }
  });

  it('runs cross-role candidate discovery, offline SQLite persistence, ML fallback, and admin approval', async () => {
    expect(getHomeRouteForRole(USER_ROLES.CANDIDATE)).toBe('/(candidate)/home');
    expect(getHomeRouteForRole(USER_ROLES.EMPLOYER)).toBe('/(employer)/dashboard');
    expect(getHomeRouteForRole(USER_ROLES.ADMIN)).toBe('/(admin)/dashboard');

    const ranked = await rankOpportunitiesWithMlFallback({
      opportunities: DEMO_OPPORTUNITIES,
      candidateProfile: { skills: ['React Native', 'JavaScript'], experience_years: 2 },
      mlUrlOverride: null,
    });
    expect(ranked.modelSource).toBe('local-baseline');
    expect(ranked.items.length).toBe(DEMO_OPPORTUNITIES.length);

    const topJob = ranked.items[0];
    await setSavedJobLocally(topJob.id, true);
    const saved = await getSavedJobIdsLocally();
    expect(saved).toContain(topJob.id);

    const pending = await fetchEmployerVerifications('pending');
    expect(pending.items.length).toBeGreaterThan(0);
    await reviewEmployerVerification({
      employerId: pending.items[0].id,
      status: 'verified',
      reviewNotes: 'End-to-end verification passed',
      organizationName: pending.items[0].organization_name,
    });

    const verified = await fetchEmployerVerifications('verified');
    expect(verified.items.some((e) => e.id === pending.items[0].id)).toBe(true);
  });
});
