import { Router } from 'express';

import { validateAccessToken } from '../middleware/auth.middleware.js';
import { extractAuth0Identity } from '../middleware/auth-identity.middleware.js';
import { loadCurrentUser } from '../middleware/load-current-user.middleware.js';
import { validateUserProfile } from '../middleware/validate-user-profile.middleware.js';

import { updateUserProfileController } from '../controllers/users.controller.js';
import {
  generateProfilePictureUploadUrlController
} from '../controllers/users.controller.js';
import {
  completeProfilePictureUploadController,
  getProfilePictureController
} from '../controllers/users.controller.js';
import {
  validateProfilePictureCompletion
} from '../middleware/validate-profile-picture-completion.middleware.js';
import {
  validateProfilePictureUpload
} from '../middleware/validate-profile-picture.middleware.js';
  
const router = Router();

router.patch(
  '/me/profile',
  validateAccessToken,
  extractAuth0Identity,
  loadCurrentUser,
  validateUserProfile,
  updateUserProfileController
);

router.post(
  '/me/profile-picture/upload-url',
  validateAccessToken,
  extractAuth0Identity,
  loadCurrentUser,
  validateProfilePictureUpload,
  generateProfilePictureUploadUrlController
);

router.post(
  '/me/profile-picture/complete',
  validateAccessToken,
  extractAuth0Identity,
  loadCurrentUser,
  validateProfilePictureCompletion,
  completeProfilePictureUploadController
);

router.get(
  '/me/profile-picture',
  validateAccessToken,
  extractAuth0Identity,
  loadCurrentUser,
  getProfilePictureController
);

export default router;