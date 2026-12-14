import type { Request, Response, NextFunction } from 'express';

import {
  completeProfilePictureUpload,
  updateUserProfile,
  UserServiceError
} from '../services/users.service.js';
import type {
  CompleteProfilePictureUploadInput
} from '../validators/profile-picture-completion.validator.js';

import type { UpdateUserProfileInput } from '../validators/user-profile.validator.js';
import {
  generateProfilePictureUploadUrl,
  S3StorageServiceError,
  generateProfilePictureDownloadUrl
} from '../services/s3-storage.service.js';

import type {
  GenerateProfilePictureUploadUrlInput
} from '../validators/profile-picture.validator.js';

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


export const generateProfilePictureUploadUrlController = async (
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

    const input = req.body as GenerateProfilePictureUploadUrlInput;

    const uploadResult = await generateProfilePictureUploadUrl({
      userId: currentUser.id,
      contentType: input.contentType,
      fileSize: input.fileSize
    });

    res.status(200).json({
      success: true,
      message: 'Profile picture upload URL generated successfully',
      data: uploadResult
    });
  } catch (error) {
    if (error instanceof S3StorageServiceError) {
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


export const completeProfilePictureUploadController = async (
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

    const input = req.body as CompleteProfilePictureUploadInput;

    const updatedUser = await completeProfilePictureUpload(
      currentUser.id,
      input
    );

    res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully',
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

export const getProfilePictureController = async (
  _req: Request,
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

    if (!currentUser.profilePictureKey) {
      res.status(404).json({
        success: false,
        message: 'Profile picture not found',
        code: 'PROFILE_PICTURE_NOT_FOUND'
      });
      return;
    }

    const downloadResult = await generateProfilePictureDownloadUrl(
      currentUser.id,
      currentUser.profilePictureKey
    );

    res.status(200).json({
      success: true,
      message: 'Profile picture URL generated successfully',
      data: {
        profilePictureUrl: downloadResult.downloadUrl,
        expiresIn: downloadResult.expiresIn
      }
    });
  } catch (error) {
    if (error instanceof S3StorageServiceError) {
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
