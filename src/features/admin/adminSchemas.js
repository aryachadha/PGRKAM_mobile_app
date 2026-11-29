import { z } from 'zod';
import { sanitizeText } from '../auth/schemas';

export const verificationReviewSchema = z.object({
  status: z.enum(['verified', 'rejected', 'pending']),
  reviewNotes: z
    .string()
    .trim()
    .min(3, 'Provide concise review notes (at least 3 characters)')
    .max(300, 'Keep review notes under 300 characters')
    .transform(sanitizeText),
});

export const missionProgramSchema = z.object({
  kind: z.enum(['skill_program', 'counselling_program']),
  title: z
    .string()
    .trim()
    .min(4, 'Title must be at least 4 characters')
    .max(100, 'Keep title under 100 characters')
    .transform(sanitizeText),
  organizer: z.string().trim().min(3, 'Organizer name is required').max(80).transform(sanitizeText),
  focusLabel: z
    .string()
    .trim()
    .min(2, 'Enter sector or target countries')
    .max(80)
    .transform(sanitizeText),
  city: z.string().trim().min(2, 'Select a Punjab hub city').transform(sanitizeText),
  locationName: z
    .string()
    .trim()
    .min(3, 'Provide venue / centre address')
    .max(100)
    .transform(sanitizeText),
  description: z
    .string()
    .trim()
    .min(10, 'Provide brief details (min 10 chars)')
    .max(500)
    .transform(sanitizeText),
});
