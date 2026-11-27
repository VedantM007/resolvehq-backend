import type { Request, Response, NextFunction } from 'express';

import { customerRegistrationSchema } from '../validators/registration.validator.js';

export const validateCustomerRegistration = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const result = customerRegistrationSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: 'Registration validation failed',
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });

    return;
  }

  // Replace the original body with validated and sanitized data.
  req.body = result.data;

  next();
};