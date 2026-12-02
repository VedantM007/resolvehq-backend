import { z } from 'zod';

export const updateUserProfileSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, 'First name cannot be empty')
      .max(100, 'First name cannot exceed 100 characters')
      .optional(),

    lastName: z
      .string()
      .trim()
      .min(1, 'Last name cannot be empty')
      .max(100, 'Last name cannot exceed 100 characters')
      .optional()
  })
  .strict()
  .refine(
    (data) =>
      data.firstName !== undefined ||
      data.lastName !== undefined,
    {
      message: 'At least one profile field must be provided'
    }
  );

export type UpdateUserProfileInput = z.infer<
  typeof updateUserProfileSchema
>;