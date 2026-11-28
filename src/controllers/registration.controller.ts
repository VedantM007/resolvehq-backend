import type { Request, Response, NextFunction } from 'express';

import {
  registerCustomer,
  RegistrationServiceError
} from '../services/registration.service.js';

import type { CustomerRegistrationInput } from '../types/registration.types.js';

export const registerCustomerController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const identity = res.locals.auth0Identity;
    const userInfo = res.locals.auth0UserInfo;

    // Ensure authentication details are available.
    if (!identity || !userInfo) {
      res.status(401).json({
        success: false,
        message: 'Authentication details not found'
      });
      return;
    }

    // Request body has already been validated by middleware.
    const registration = req.body as CustomerRegistrationInput;

    // Execute customer registration.
    const result = await registerCustomer({
      registration,
      auth0Issuer: identity.issuer,
      auth0Subject: identity.subject,
      email: userInfo.email
    });

    // Return 201 for newly created accounts, 200 for retries.
    const statusCode = result.isNewUser ? 201 : 200;

    res.status(statusCode).json({
      success: true,
      message: result.isNewUser
        ? 'Customer account created successfully'
        : 'Customer account already exists',
      data: {
        id: result.id,
        firstName: result.firstName,
        lastName: result.lastName,
        email: result.email,
        role: result.role,
        profilePictureKey: result.profilePictureKey,
        onboardingCompletedAt: result.onboardingCompletedAt,
        createdAt: result.createdAt,
        isNewUser: result.isNewUser
      }
    });
  } catch (error) {
    // Handle known registration errors.
    if (error instanceof RegistrationServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        code: error.code
      });
      return;
    }

    // Forward unexpected errors to centralized error handling.
    next(error);
  }
};