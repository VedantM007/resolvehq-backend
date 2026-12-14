import {
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand
} from '@aws-sdk/client-s3';

import { randomUUID } from 'node:crypto';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { s3Client } from '../config/s3.js';
import { env } from '../config/env.js';


export const MAX_PROFILE_PICTURE_SIZE = 5 * 1024 * 1024;

export const UPLOAD_URL_EXPIRY_SECONDS = 300;
export const DOWNLOAD_URL_EXPIRY_SECONDS = 300;

const ALLOWED_CONTENT_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
} as const;

export type ProfilePictureContentType =
  keyof typeof ALLOWED_CONTENT_TYPES;

interface GenerateProfilePictureUploadUrlParams {
  userId: string;
  contentType: ProfilePictureContentType;
  fileSize: number;
}

interface ProfilePictureUploadUrlResult {
  uploadUrl: string;
  objectKey: string;
  expiresIn: number;
}

export interface S3ObjectMetadata {
  contentType: string | undefined;
  contentLength: number | undefined;
}

export class S3StorageServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string
  ) {
    super(message);
    this.name = 'S3StorageServiceError';
  }
}

export const generateProfilePictureUploadUrl = async (
  params: GenerateProfilePictureUploadUrlParams
): Promise<ProfilePictureUploadUrlResult> => {
  const { userId, contentType, fileSize } = params;

  if (
    !Object.prototype.hasOwnProperty.call(
      ALLOWED_CONTENT_TYPES,
      contentType
    )
  ) {
    throw new S3StorageServiceError(
      'Unsupported profile picture format',
      400,
      'UNSUPPORTED_FILE_TYPE'
    );
  }

  if (
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_PROFILE_PICTURE_SIZE
  ) {
    throw new S3StorageServiceError(
      'Profile picture must be between 1 byte and 5 MB',
      400,
      'INVALID_FILE_SIZE'
    );
  }

  const extension = ALLOWED_CONTENT_TYPES[contentType];

  const objectKey =
    `profile-pictures/${userId}/${randomUUID()}.${extension}`;

  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET_NAME,
    Key: objectKey,
    ContentType: contentType,
    ContentLength: fileSize
  });

  const uploadUrl = await getSignedUrl(
    s3Client,
    command,
    {
      expiresIn: UPLOAD_URL_EXPIRY_SECONDS
    }
  );

  return {
    uploadUrl,
    objectKey,
    expiresIn: UPLOAD_URL_EXPIRY_SECONDS
  };
};

export const getProfilePictureMetadata = async (
  objectKey: string
): Promise<S3ObjectMetadata> => {
  const result = await s3Client.send(
    new HeadObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: objectKey
    })
  );

  return {
    contentType: result.ContentType,
    contentLength: result.ContentLength
  };
};

export const deleteProfilePicture = async (
  objectKey: string
): Promise<void> => {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: objectKey
    })
  );
};

export const getProfilePictureFileHeader = async (
  objectKey: string
): Promise<Uint8Array> => {
  const result = await s3Client.send(
    new GetObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: objectKey,
      Range: 'bytes=0-11'
    })
  );

  if (!result.Body) {
    throw new Error('Unable to read uploaded profile picture');
  }

  return result.Body.transformToByteArray();
};

export const generateProfilePictureDownloadUrl = async (
  userId: string,
  objectKey: string
): Promise<{
  downloadUrl: string;
  expiresIn: number;
}> => {
  const expectedPrefix = `profile-pictures/${userId}/`;

  if (!objectKey.startsWith(expectedPrefix)) {
    throw new S3StorageServiceError(
      'Invalid profile picture reference',
      403,
      'INVALID_PROFILE_PICTURE_REFERENCE'
    );
  }

  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET_NAME,
    Key: objectKey,
    ResponseContentDisposition: 'inline'
  });

  const downloadUrl = await getSignedUrl(
    s3Client,
    command,
    {
      expiresIn: DOWNLOAD_URL_EXPIRY_SECONDS
    }
  );

  return {
    downloadUrl,
    expiresIn: DOWNLOAD_URL_EXPIRY_SECONDS
  };
};