import { z } from 'zod';

export const jobListingSchema = z
  .object({
    title: z.string().trim().min(3, 'Job title must be at least 3 characters').max(120),
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(2000),
    responsibilities: z.string().trim().max(1500).optional(),
    qualifications: z.string().trim().max(1000).optional(),
    category: z.enum(['job', 'gig', 'skill', 'counselling']),
    employment_type: z.enum([
      'full_time',
      'part_time',
      'gig',
      'internship',
      'contract',
      'training',
    ]),
    min_experience_years: z.coerce.number().min(0).max(40),
    education_required: z.string().trim().min(2, 'Specify education requirement').max(80),
    salary_min: z.coerce.number().min(0).optional().or(z.literal('')),
    salary_max: z.coerce.number().min(0).optional().or(z.literal('')),
    salary_period: z.enum(['hr', 'day', 'mo', 'yr', 'stipend']),
    vacancies: z.coerce.number().int().min(1, 'At least 1 vacancy required').max(500),
    location_name: z.string().trim().min(3, 'Enter facility or area address').max(160),
    city: z.string().trim().min(2, 'Select a Punjab city'),
    skills: z.array(z.string()).min(1, 'Select at least one required skill'),
    external_apply_url: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
        message: 'Enter a valid URL starting with http:// or https://',
      }),
  })
  .refine(
    (d) => {
      if (d.salary_min && d.salary_max) {
        return Number(d.salary_max) >= Number(d.salary_min);
      }
      return true;
    },
    {
      message: 'Maximum salary must be >= minimum salary',
      path: ['salary_max'],
    }
  );
