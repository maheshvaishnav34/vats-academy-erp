// ============================================================
//  src/modules/auth/auth.routes.ts
//  Express Router for all Authentication endpoints.
// ============================================================

import { Router } from 'express';
import { authController } from './auth.controller';
import { requireAuth } from './auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { authRateLimiter } from '../../middlewares/rateLimiter.middleware';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} from './auth.validation';

export const authRouter = Router();

/* ─── Public Authentication Routes ──────────────────────── */

// 1. User Registration
authRouter.post(
  '/register',
  validate({ body: registerSchema }),
  authController.register,
);

// 2. User Login (Email or Mobile)
authRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  authController.login,
);

// 3. Refresh Token with Rotation
authRouter.post(
  '/refresh',
  validate({ body: refreshTokenSchema }),
  authController.refresh,
);

// 4. Secure Logout
authRouter.post(
  '/logout',
  authController.logout,
);

// 5. Forgot Password (Request Reset Link/Token)
authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);

// 6. Reset Password with Token
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword,
);

/* ─── Protected Routes (Requires Authentication) ────────── */

// 7. Change Password
authRouter.post(
  '/change-password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  authController.changePassword,
);

// 8 & 9. User Profile
authRouter
  .route('/profile')
  .get(requireAuth, authController.getProfile)
  .patch(
    requireAuth,
    validate({ body: updateProfileSchema }),
    authController.updateProfile,
  );
