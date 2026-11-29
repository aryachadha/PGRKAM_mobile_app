import { z } from 'zod';

/**
 * Trim and normalize user-entered strings before persistence,
 * stripping ASCII control characters and angle-bracket HTML markup.
 */
export function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
}

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), {
    message: 'Enter a valid URL starting with http:// or https://',
  });

const phoneSchema = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || /^[+]?[0-9\s-]{8,15}$/.test(val), {
    message: 'Enter a valid phone number (8-15 digits)',
  });

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: phoneSchema,
    role: z.enum(['candidate', 'employer'], {
      message: 'Select either Candidate or Employer',
    }),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

export const candidateOnboardingSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(80),
    phone: phoneSchema,
    headline: z.string().trim().min(2, 'Add a short career headline').max(120),
    education: z.string().trim().min(2, 'Highest qualification is required').max(120),
    experienceYears: z.coerce
      .number({ message: 'Enter valid years of experience' })
      .min(0, 'Experience cannot be negative')
      .max(50, 'Enter 50 or fewer years'),
    skills: z.array(z.string()).min(1, 'Select at least one skill'),
    preferredCategories: z.array(z.string()).min(1, 'Choose at least one opportunity category'),
    preferredLocations: z.array(z.string()).min(1, 'Select at least one Punjab location'),
    expectedSalaryMin: z.coerce.number().min(0).optional().or(z.literal('')),
    expectedSalaryMax: z.coerce.number().min(0).optional().or(z.literal('')),
    employmentType: z.enum(['full_time', 'part_time', 'gig', 'internship', 'contract']),
    resumeUrl: optionalUrlSchema,
    languages: z.array(z.string()).min(1, 'Select at least one language'),
    availabilityStatus: z.enum(['available', 'open_to_offers', 'not_looking']),
    locationConsent: z.boolean(),
    city: z.string().trim().min(2, 'Select your current city'),
  })
  .refine(
    (data) => {
      if (data.expectedSalaryMin && data.expectedSalaryMax) {
        return Number(data.expectedSalaryMax) >= Number(data.expectedSalaryMin);
      }
      return true;
    },
    {
      message: 'Maximum salary must be greater than or equal to minimum salary',
      path: ['expectedSalaryMax'],
    }
  );

export const employerOnboardingSchema = z.object({
  fullName: z.string().trim().min(2, 'Contact person name is required').max(80),
  phone: phoneSchema,
  organizationName: z.string().trim().min(2, 'Organization name is required').max(120),
  industry: z.string().trim().min(2, 'Industry is required').max(80),
  contactEmail: z
    .string()
    .trim()
    .min(1, 'Organization email is required')
    .email('Enter a valid organization email'),
  contactPhone: phoneSchema,
  websiteUrl: optionalUrlSchema,
  companyDescription: z
    .string()
    .trim()
    .min(15, 'Add a brief description (at least 15 characters)')
    .max(600),
  organizationLocation: z.string().trim().min(3, 'Enter street/sector address').max(160),
  city: z.string().trim().min(2, 'Select your Punjab city'),
});
