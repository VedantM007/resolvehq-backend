import { pool } from "../config/database.js";

import type { ResolveHQUser } from "../types/user.types.js";
import type { UpdateUserProfileInput } from "../validators/user-profile.validator.js";

export class UserServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "UserServiceError";
  }
}

export const updateUserProfile = async (
  userId: string,
  input: UpdateUserProfileInput,
): Promise<ResolveHQUser> => {
  const result = await pool.query<ResolveHQUser>(
    `
      UPDATE users
      SET
        first_name = COALESCE($2, first_name),
        last_name = COALESCE($3, last_name)
      WHERE id = $1
        AND is_active = TRUE
      RETURNING
        id,
        first_name AS "firstName",
        last_name AS "lastName",
        email,
        (
          SELECT r.name
          FROM roles r
           WHERE r.id = users.role_id
          ) AS role,
        profile_picture_key AS "profilePictureKey",
        is_active AS "isActive",
        onboarding_completed_at::TEXT AS "onboardingCompletedAt",
        created_at::TEXT AS "createdAt"
    `,
    [userId, input.firstName ?? null, input.lastName ?? null],
  );

  const updatedUser = result.rows[0];

  if (!updatedUser) {
    throw new UserServiceError(
      "User account not found or inactive",
      404,
      "USER_NOT_FOUND",
    );
  }

  return updatedUser;
};
