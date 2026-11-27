import { z } from 'zod';

export const auth0UserInfoSchema = z.object({
  sub: z.string().min(1, 'Auth0 subject is required'),

  email: z
    .string()
    .email('A valid email address is required'),

  email_verified: z.literal(true),

  given_name: z.string().optional(),

  family_name: z.string().optional()
});

export type Auth0UserInfo = z.infer<
  typeof auth0UserInfoSchema
>;