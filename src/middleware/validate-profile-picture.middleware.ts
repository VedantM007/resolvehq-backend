import type { Request, Response, NextFunction } from 'express';

import {
  generateProfilePictureUploadUrlSchema
} from '../validators/profile-picture.validator.js';

export const validateProfilePictureUpload = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const result = generateProfilePictureUploadUrlSchema.safeParse(
    req.body
  );

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid profile picture upload request',
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });

    return;
  }

  req.body = result.data;

  next();
};