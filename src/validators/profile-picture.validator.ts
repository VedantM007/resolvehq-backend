import { z } from 'zod';

export const generateProfilePictureUploadUrlSchema = z
  .object({
    contentType: z.enum([
      'image/jpeg',
      'image/png',
      'image/webp'
    ]),

    fileSize: z
      .number()
      .int('File size must be an integer')
      .positive('File size must be greater than zero')
      .max(
        5 * 1024 * 1024,
        'Profile picture cannot exceed 5 MB'
      )
  })
  .strict();

export type GenerateProfilePictureUploadUrlInput = z.infer<
  typeof generateProfilePictureUploadUrlSchema
>;