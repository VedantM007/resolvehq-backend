import type { Request, Response, NextFunction } from 'express';

import { getAuth0UserInfo } from '../services/auth0-userinfo.service.js';

export const loadAuth0UserInfo = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const identity = res.locals.auth0Identity;
    const accessToken = req.auth?.token;

    if (!identity || !accessToken) {
      res.status(401).json({
        success: false,
        message: 'Authentication details not found'
      });
      return;
    }

    const userInfo = await getAuth0UserInfo({
      accessToken,
      expectedSubject: identity.subject
    });

    res.locals.auth0UserInfo = userInfo;

    next();
  } catch (error) {
    next(error);
  }
};