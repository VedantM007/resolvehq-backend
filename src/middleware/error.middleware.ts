import type { Request, Response, NextFunction } from 'express';

import { RegistrationServiceError } from '../services/registration.service.js';

import { S3StorageServiceError } from '../services/s3-storage.service.js';
export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Registration service errors
  if (error instanceof RegistrationServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code
    });
    return;
  }
// S3 storage service errors
if (error instanceof S3StorageServiceError) {
  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    code: error.code
  });
  return;
}
  // Auth0 JWT validation errors
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 401
  ) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired access token'
    });
    return;
  }

  // Unexpected errors
  console.error('Unhandled application error:', error);

  res.status(500).json({
    success: false,
    message: 'An unexpected error occurred'
  });
};