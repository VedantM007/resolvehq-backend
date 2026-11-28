import { Router } from 'express';

import { validateAccessToken } from '../middleware/auth.middleware.js';
import { extractAuth0Identity } from '../middleware/auth-identity.middleware.js';
import { loadAuth0UserInfo } from '../middleware/load-auth0-userinfo.middleware.js';
import { validateCustomerRegistration } from '../middleware/validate-registration.middleware.js';

import { registerCustomerController } from '../controllers/registration.controller.js';

const router = Router();

router.post(
  '/registration',
  validateAccessToken,
  extractAuth0Identity,
  loadAuth0UserInfo,
  validateCustomerRegistration,
  registerCustomerController
);

export default router;