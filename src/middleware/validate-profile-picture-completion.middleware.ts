import type { Request, Response, NextFunction } from 'express';

import {
  completeProfilePictureUploadSchema
} from '../validators/profile-picture-completion.validator.js';

export const validateProfilePictureCompletion = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const result = completeProfilePictureUploadSchema.safeParse(
    req.body
  );

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid profile picture completion request',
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