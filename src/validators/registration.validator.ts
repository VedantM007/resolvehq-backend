import { z } from 'zod';

export const customerRegistrationSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name cannot exceed 100 characters'),

  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name cannot exceed 100 characters'),

  termsAccepted: z
    .boolean()
    .refine((value) => value === true, {
      message: 'You must accept the terms and conditions'
    }),

  termsVersion: z
    .string()
    .trim()
    .min(1, 'Terms version is required')
    .max(50, 'Terms version cannot exceed 50 characters')
}).strict();