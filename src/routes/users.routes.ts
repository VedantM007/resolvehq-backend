import { Router } from 'express';

import { validateAccessToken } from '../middleware/auth.middleware.js';
import { extractAuth0Identity } from '../middleware/auth-identity.middleware.js';
import { loadCurrentUser } from '../middleware/load-current-user.middleware.js';
import { validateUserProfile } from '../middleware/validate-user-profile.middleware.js';

import { updateUserProfileController } from '../controllers/users.controller.js';

const router = Router();

router.patch(
  '/me/profile',
  validateAccessToken,
  extractAuth0Identity,
  loadCurrentUser,
  validateUserProfile,
  updateUserProfileController
);

export default router;