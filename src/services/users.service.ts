import { pool } from "../config/database.js";

import type { ResolveHQUser } from "../types/user.types.js";
import type { UpdateUserProfileInput } from "../validators/user-profile.validator.js";
import {
  getProfilePictureMetadata,
  getProfilePictureFileHeader,
  deleteProfilePicture,
  MAX_PROFILE_PICTURE_SIZE,
  S3StorageServiceError
} from './s3-storage.service.js';

import type {
  CompleteProfilePictureUploadInput
} from '../validators/profile-picture-completion.validator.js';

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


const getVerifiedImageType = (
  header: Uint8Array
): 'image/jpeg' | 'image/png' | 'image/webp' | null => {
  // JPEG signature: FF D8 FF
  if (
    header[0] === 0xff &&
    header[1] === 0xd8 &&
    header[2] === 0xff
  ) {
    return 'image/jpeg';
  }

  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47 &&
    header[4] === 0x0d &&
    header[5] === 0x0a &&
    header[6] === 0x1a &&
    header[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF at offset 0 and WEBP at offset 8
  if (
    header.length >= 12 &&
    String.fromCharCode(...header.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...header.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
};

export const completeProfilePictureUpload = async (
  userId: string,
  input: CompleteProfilePictureUploadInput
): Promise<ResolveHQUser> => {
  const { objectKey } = input;

  const expectedPrefix = `profile-pictures/${userId}/`;

  if (!objectKey.startsWith(expectedPrefix)) {
    throw new UserServiceError(
      'Profile picture does not belong to the authenticated user',
      403,
      'PROFILE_PICTURE_ACCESS_DENIED'
    );
  }

  const metadata = await getProfilePictureMetadata(objectKey);

  if (
    !metadata.contentLength ||
    metadata.contentLength <= 0 ||
    metadata.contentLength > MAX_PROFILE_PICTURE_SIZE
  ) {
    throw new UserServiceError(
      'Profile picture must be between 1 byte and 5 MB',
      400,
      'INVALID_FILE_SIZE'
    );
  }

  const allowedContentTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  if (
    !metadata.contentType ||
    !allowedContentTypes.includes(metadata.contentType)
  ) {
    throw new UserServiceError(
      'Unsupported profile picture format',
      400,
      'UNSUPPORTED_FILE_TYPE'
    );
  }

  const header = await getProfilePictureFileHeader(objectKey);
  const verifiedContentType = getVerifiedImageType(header);

  if (verifiedContentType !== metadata.contentType) {
    throw new UserServiceError(
      'Uploaded file content does not match its declared image format',
      400,
      'INVALID_IMAGE_CONTENT'
    );
  }

  const extension = objectKey.split('.').pop()?.toLowerCase();

  const expectedExtensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  if (extension !== expectedExtensions[verifiedContentType]) {
    throw new UserServiceError(
      'Image extension does not match its content',
      400,
      'INVALID_IMAGE_EXTENSION'
    );
  }

  const client = await pool.connect();

  let previousObjectKey: string | null = null;

  try {
    await client.query('BEGIN');

    const existingUser = await client.query<{
      profilePictureKey: string | null;
    }>(
      `
        SELECT profile_picture_key AS "profilePictureKey"
        FROM users
        WHERE id = $1
          AND is_active = TRUE
        FOR UPDATE
      `,
      [userId]
    );

    const user = existingUser.rows[0];

    if (!user) {
      throw new UserServiceError(
        'User account not found or inactive',
        404,
        'USER_NOT_FOUND'
      );
    }

    previousObjectKey = user.profilePictureKey;

    const updateResult = await client.query<ResolveHQUser>(
      `
        UPDATE users
        SET profile_picture_key = $2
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
      [userId, objectKey]
    );

    await client.query('COMMIT');

    const updatedUser = updateResult.rows[0];
    if (!updatedUser) {
  throw new UserServiceError(
    'Failed to update profile picture',
    500,
    'PROFILE_PICTURE_UPDATE_FAILED'
  );
}

    // Delete the old image only after the database update succeeds.
    if (
      previousObjectKey &&
      previousObjectKey !== objectKey
    ) {
      try {
        await deleteProfilePicture(previousObjectKey);
      } catch (error) {
        console.error(
          'Failed to delete previous profile picture:',
          error
        );
      }
    }

    return updatedUser;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};