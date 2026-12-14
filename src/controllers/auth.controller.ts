import type { Request, Response, NextFunction } from 'express';

import type { ResolveHQUser } from '../types/user.types.js';

import {
  generateProfilePictureDownloadUrl
} from '../services/s3-storage.service.js';

export const getCurrentUserController = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = res.locals.currentUser as ResolveHQUser | undefined;

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Authenticated user not found'
      });
      return;
    }

    let profilePictureUrl: string | null = null;

    if (user.profilePictureKey) {
      const downloadResult = await generateProfilePictureDownloadUrl(
        user.id,
        user.profilePictureKey
      );

      profilePictureUrl = downloadResult.downloadUrl;
    }

    res.status(200).json({
      success: true,
      message: 'Authenticated user retrieved successfully',
      data: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        profilePictureUrl,
        onboardingCompletedAt: user.onboardingCompletedAt,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};