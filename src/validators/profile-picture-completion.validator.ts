import { z } from 'zod';

export const completeProfilePictureUploadSchema = z
  .object({
    objectKey: z
      .string()
      .trim()
      .min(1, 'Object key is required')
      .max(512, 'Object key is too long')
      .regex(
        /^profile-pictures\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i,
        'Invalid profile picture object key'
      )
  })
  .strict();

export type CompleteProfilePictureUploadInput = z.infer<
  typeof completeProfilePictureUploadSchema
>;