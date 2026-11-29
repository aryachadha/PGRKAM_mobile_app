import { jobListingSchema } from '../../src/features/employer/jobSchemas';
import {
  deleteEmployerJob,
  discoverNearbyCandidates,
  fetchEmployerJobs,
  resetEmployerDemoStateForTests,
  scoreCandidateForJob,
  toggleEmployerJobActive,
  upsertEmployerJob,
} from '../../src/services/employerService';
import { dispatchMessage, fetchMessagesThread } from '../../src/services/chatService';

describe('Phase 6 Employer Job CRUD & Candidate Matching', () => {
  beforeEach(() => {
    resetEmployerDemoStateForTests();
  });

  it('validates job listings with Zod schema', () => {
    const invalid = jobListingSchema.safeParse({
      title: 'JS',
      description: 'Short',
      category: 'job',
      employment_type: 'full_time',
      min_experience_years: 0,
      education_required: 'Graduate',
      vacancies: 1,
      location_name: 'Mohali',
      city: 'Mohali (SAS Nagar)',
      skills: [],
    });
    expect(invalid.success).toBe(false);

    const valid = jobListingSchema.safeParse({
      title: 'Junior React Native Engineer',
      description: 'Develop mobile features using Expo Router, TanStack Query, and Supabase.',
      category: 'job',
      employment_type: 'full_time',
      min_experience_years: 1,
      education_required: 'Graduate',
      salary_min: 25000,
      salary_max: 45000,
      salary_period: 'mo',
      vacancies: 2,
      location_name: 'Phase 8B Industrial Area',
      city: 'Mohali (SAS Nagar)',
      skills: ['JavaScript', 'React Native'],
      external_apply_url: '',
    });
    expect(valid.success).toBe(true);
  });

  it('creates, pauses, and deletes employer jobs in local preview store', async () => {
    const created = await upsertEmployerJob(null, {
      title: 'Cloud Support Trainee',
      description: 'Support Punjab cloud deployments and customer onboarding.',
      category: 'job',
      employment_type: 'full_time',
      min_experience_years: 0,
      education_required: 'Graduate',
      vacancies: 3,
      location_name: 'Sector 17',
      city: 'Chandigarh',
      skills: ['SQL'],
    });
    expect(created.title).toBe('Cloud Support Trainee');

    await toggleEmployerJobActive(null, created.id, false);
    const listAfterPause = await fetchEmployerJobs(null);
    expect(listAfterPause.find((j) => j.id === created.id).is_active).toBe(false);

    await deleteEmployerJob(null, created.id);
    const listAfterDelete = await fetchEmployerJobs(null);
    expect(listAfterDelete.find((j) => j.id === created.id)).toBeUndefined();
  });

  it('discovers nearby consented candidates filtered by radius, skills, experience, and education', async () => {
    const job = {
      id: 'demo-job-1',
      latitude: 30.7089,
      longitude: 76.7011,
      min_experience_years: 1,
      skills: ['JavaScript', 'React Native', 'SQL'],
    };

    const matches = await discoverNearbyCandidates({
      job,
      radiusKm: 25,
      requiredSkills: ['React Native'],
      minExperience: 1,
      educationFilter: 'B.Tech',
    });

    expect(matches).toHaveLength(1);
    expect(matches[0].display_name).toBe('Simranpreet K.');
    expect(matches[0].matchPercentage).toBeGreaterThan(80);
    // Ensure exact GPS / email / phone are never exposed in discovery results
    expect(matches[0].email).toBeUndefined();
    expect(matches[0].phone).toBeUndefined();

    const score = scoreCandidateForJob(matches[0], job);
    expect(score.matchedSkills).toEqual(['JavaScript', 'React Native', 'SQL']);
  });
});

describe('Phase 6 Real-Time Chat Service Lifecycle', () => {
  it('loads starter thread and tracks message dispatch success vs failure', async () => {
    const thread = await fetchMessagesThread({
      currentUserId: 'local-user',
      peerId: 'demo-cand-1',
      jobId: 'demo-job-1',
    });
    expect(thread.length).toBeGreaterThan(0);

    const delivered = await dispatchMessage({
      senderId: 'local-user',
      receiverId: 'demo-cand-1',
      jobId: 'demo-job-1',
      body: 'Are you available for a Mohali interview tomorrow?',
    });
    expect(delivered.delivery_status).toBe('delivered');

    await expect(
      dispatchMessage({
        senderId: 'local-user',
        receiverId: 'demo-cand-1',
        body: 'Test failure',
        simulateFailure: true,
      })
    ).rejects.toThrow(/Network error/i);
  });
});
