import {
  candidateOnboardingSchema,
  employerOnboardingSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  sanitizeText,
} from '../../src/features/auth/schemas';
import { calculateCandidateCompletion } from '../../src/services/profileService';
import { signInWithEmail, signOutUser, signUpWithEmail } from '../../src/services/authService';
import { useAuthStore } from '../../src/store/authStore';

describe('Phase 2 Auth & Profile Zod Schemas', () => {
  it('sanitizes control characters and surrounding whitespace', () => {
    expect(sanitizeText('  Mohali \u0007Hub \n')).toBe('Mohali Hub');
  });

  it('validates login credentials', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: '123' }).success).toBe(false);
    expect(
      loginSchema.safeParse({ email: 'arya@punjab.gov.in', password: 'Password1' }).success
    ).toBe(true);
  });

  it('enforces strong password, matching confirmPassword, and candidate/employer role only', () => {
    const mismatch = registerSchema.safeParse({
      fullName: 'Simran Kaur',
      email: 'simran@example.com',
      phone: '+91 9876543210',
      role: 'admin',
      password: 'Password1',
      confirmPassword: 'Password2',
    });
    expect(mismatch.success).toBe(false);

    const valid = registerSchema.safeParse({
      fullName: 'Simran Kaur',
      email: 'simran@example.com',
      phone: '+91 9876543210',
      role: 'employer',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(valid.success).toBe(true);
  });

  it('validates forgot password email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'not-an-email' }).success).toBe(false);
    expect(forgotPasswordSchema.safeParse({ email: 'user@example.com' }).success).toBe(true);
  });

  it('validates candidate salary range ordering and employer profile fields', () => {
    const badSalary = candidateOnboardingSchema.safeParse({
      fullName: 'Harpreet Singh',
      phone: '9876543210',
      headline: 'Solar Technician',
      education: 'ITI Electrical',
      experienceYears: 2,
      skills: ['Solar PV Installation'],
      preferredCategories: ['job'],
      preferredLocations: ['Chandigarh'],
      expectedSalaryMin: 40000,
      expectedSalaryMax: 25000,
      employmentType: 'full_time',
      resumeUrl: '',
      languages: ['Punjabi'],
      availabilityStatus: 'available',
      locationConsent: true,
      city: 'Chandigarh',
    });
    expect(badSalary.success).toBe(false);

    const validEmployer = employerOnboardingSchema.safeParse({
      fullName: 'Rajesh Sharma',
      phone: '9876543210',
      organizationName: 'Tricity Clean Grid Pvt Ltd',
      industry: 'Renewable Energy',
      contactEmail: 'hr@tricitygrid.in',
      contactPhone: '9876543210',
      websiteUrl: 'https://tricitygrid.in',
      companyDescription: 'Installing commercial and residential solar microgrids across Punjab.',
      organizationLocation: 'Plot 14, Industrial Area Phase 2',
      city: 'Chandigarh',
    });
    expect(validEmployer.success).toBe(true);
  });

  it('computes candidate profile completion score accurately', () => {
    const minimal = calculateCandidateCompletion({ fullName: 'A' });
    const full = calculateCandidateCompletion({
      fullName: 'Simran',
      phone: '9876543210',
      headline: 'Developer',
      education: 'B.Tech',
      experienceYears: 2,
      skills: ['JavaScript'],
      preferredCategories: ['job'],
      preferredLocations: ['Mohali'],
      resumeUrl: 'https://example.com/resume.pdf',
      city: 'Mohali',
    });
    expect(minimal).toBe(20);
    expect(full).toBe(100);
  });
});

describe('Auth Service Guards & Session Clearing', () => {
  it('throws clear configuration error when Supabase env is not configured', async () => {
    await expect(
      signInWithEmail({ email: 'test@example.com', password: 'Password1' })
    ).rejects.toThrow(/Supabase is not configured/i);

    await expect(
      signUpWithEmail({
        email: 'test@example.com',
        password: 'Password1',
        fullName: 'Test User',
        phone: '',
        role: 'candidate',
      })
    ).rejects.toThrow(/Supabase is not configured/i);
  });

  it('clears Zustand auth store on signOutUser', async () => {
    useAuthStore.setState({
      session: { user: { id: 'u1' } },
      user: { id: 'u1' },
      profile: { id: 'u1', role: 'candidate' },
    });
    await signOutUser();
    expect(useAuthStore.getState().session).toBeNull();
    expect(useAuthStore.getState().profile).toBeNull();
  });
});
