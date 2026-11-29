import { Router } from 'express';
import { getCurrentUserController } from '../controllers/auth.controller.js';
import { validateAccessToken } from '../middleware/auth.middleware.js';
import { extractAuth0Identity } from '../middleware/auth-identity.middleware.js';
import { loadAuth0UserInfo } from '../middleware/load-auth0-userinfo.middleware.js';
import { validateCustomerRegistration } from '../middleware/validate-registration.middleware.js';

import { registerCustomerController } from '../controllers/registration.controller.js';
import { loadCurrentUser } from '../middleware/load-current-user.middleware.js';

const router = Router();

router.post(
  '/registration',
  validateAccessToken,
  extractAuth0Identity,
  loadAuth0UserInfo,
  validateCustomerRegistration,
  registerCustomerController
);

router.get(
  '/me',
  validateAccessToken,
  extractAuth0Identity,
  loadCurrentUser,
  getCurrentUserController
);

export default router;