import {
  computeMissionAnalytics,
  createMissionProgram,
  fetchAdminOverview,
  fetchEmployerVerifications,
  fetchModerationListings,
  resetAdminDemoStateForTests,
  reviewEmployerVerification,
  toggleListingVisibility,
} from '../../src/services/adminService';
import {
  missionProgramSchema,
  verificationReviewSchema,
} from '../../src/features/admin/adminSchemas';

describe('Phase 9 Admin Service & Governance Schemas', () => {
  beforeEach(() => {
    resetAdminDemoStateForTests();
  });

  it('validates verification review and mission program schemas with sanitization', () => {
    const badReview = verificationReviewSchema.safeParse({
      status: 'verified',
      reviewNotes: 'ok',
    });
    expect(badReview.success).toBe(false);

    const goodReview = verificationReviewSchema.safeParse({
      status: 'verified',
      reviewNotes: '  CIN & GST verified\u0000  ',
    });
    expect(goodReview.success).toBe(true);
    expect(goodReview.data.reviewNotes).toBe('CIN & GST verified');

    const goodProg = missionProgramSchema.safeParse({
      kind: 'skill_program',
      title: 'Punjab EV Service Bootcamp',
      organizer: 'PGRKAM Skill Cell',
      focusLabel: 'EV Diagnostics',
      city: 'Mohali (SAS Nagar)',
      locationName: 'District Employment Bureau',
      description: 'Four-week practical EV battery diagnostics workshop.',
    });
    expect(goodProg.success).toBe(true);
  });

  it('approves employer verification and appends an audit trail entry', async () => {
    const before = await fetchEmployerVerifications('pending');
    const pendingEmp = before.items[0];
    expect(pendingEmp).toBeTruthy();

    await reviewEmployerVerification({
      employerId: pendingEmp.id,
      status: 'verified',
      reviewNotes: 'Verified MSME and GST records',
      organizationName: pendingEmp.organization_name,
    });

    const after = await fetchEmployerVerifications('verified');
    expect(after.items.some((e) => e.id === pendingEmp.id)).toBe(true);

    const overview = await fetchAdminOverview();
    expect(overview.auditLogs[0].action).toBe('verification_verified');
    expect(overview.auditLogs[0].target_label).toBe(pendingEmp.organization_name);
  });

  it('suspends/reactivates listings and publishes new PGRKAM programs', async () => {
    const initial = await fetchModerationListings('all');
    const target = initial.items[0];

    await toggleListingVisibility({
      id: target.id,
      kind: target.kind,
      nextActive: false,
      reason: 'Duplicate vacancy flagged',
      title: target.title,
    });

    const afterSuspend = await fetchModerationListings('all');
    expect(afterSuspend.items.find((l) => l.id === target.id).is_active).toBe(false);

    const created = await createMissionProgram({
      kind: 'counselling_program',
      title: 'Verified Overseas Nursing Guidance',
      organizer: 'PGRKAM Foreign Cell',
      focusLabel: 'UK, Canada',
      city: 'Jalandhar',
      locationName: 'DOABE Counselling Hub',
      description: 'Authorized pathway orientation without unregistered agents.',
    });

    expect(created.category).toBe('counselling');
    const afterCreate = await fetchModerationListings('counselling');
    expect(afterCreate.items.some((l) => l.title === 'Verified Overseas Nursing Guidance')).toBe(
      true
    );
  });

  it('computes mission analytics category and district distributions', () => {
    const metrics = computeMissionAnalytics({
      employers: [
        { verification_status: 'verified' },
        { verification_status: 'pending' },
        { verification_status: 'verified' },
      ],
      listings: [
        { category: 'job', city: 'Mohali', skills: ['React Native'], is_active: true },
        { category: 'skill', city: 'Mohali', skills: ['Solar PV'], is_active: true },
        { category: 'gig', city: 'Ludhiana', skills: ['Delivery'], is_active: false },
      ],
    });

    expect(metrics.summary.verificationRate).toBe(67);
    expect(metrics.summary.activeListings).toBe(2);
    expect(metrics.summary.suspendedListings).toBe(1);
    expect(metrics.districtDistribution[0].city).toBe('Mohali');
    expect(metrics.districtDistribution[0].count).toBe(2);
  });
});
