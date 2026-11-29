import type { Request, Response } from 'express';

import type { ResolveHQUser } from '../types/user.types.js';

export const getCurrentUserController = (
  _req: Request,
  res: Response
): void => {
  const user = res.locals.currentUser as ResolveHQUser | undefined;

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authenticated user not found'
    });
    return;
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
      profilePictureUrl: null,
      onboardingCompletedAt: user.onboardingCompletedAt,
      createdAt: user.createdAt
    }
  });
};