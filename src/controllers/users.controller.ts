import type { Request, Response, NextFunction } from 'express';

import {
  updateUserProfile,
  UserServiceError
} from '../services/users.service.js';

import type { UpdateUserProfileInput } from '../validators/user-profile.validator.js';

export const updateUserProfileController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const currentUser = res.locals.currentUser;

    if (!currentUser) {
      res.status(401).json({
        success: false,
        message: 'Authenticated user not found'
      });
      return;
    }

    const input = req.body as UpdateUserProfileInput;

    const updatedUser = await updateUserProfile(
      currentUser.id,
      input
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: updatedUser.id,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        role: updatedUser.role,
        profilePictureUrl: null,
        onboardingCompletedAt: updatedUser.onboardingCompletedAt,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (error) {
    if (error instanceof UserServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        code: error.code
      });
      return;
    }

    next(error);
  }
};