import type { Auth0Identity } from './auth.types.js';
import type { ResolveHQUser } from './user.types.js';
import type { Auth0UserInfo } from '../validators/auth0-userinfo.validator.js';

declare global {
  namespace Express {
    interface Locals {
      auth0Identity?: Auth0Identity;
      auth0UserInfo?: Auth0UserInfo;
      currentUser?: ResolveHQUser;
    }
  interface Request {
  auth?: {
    token: string;
    payload: Record<string, unknown>;
  };
}
  }
}

export {};