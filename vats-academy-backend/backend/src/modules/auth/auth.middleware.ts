// ============================================================
//  src/modules/auth/auth.middleware.ts
//  Authentication guard for protected routes.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { TokenService } from '../../services/token.service';
import { authRepository } from './auth.repository';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

/**
 * Ensures the incoming request includes a valid Bearer JWT access token
 * and that the associated user account is active.
 */
export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Authentication required. Missing Bearer token.');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw ApiError.unauthorized('Authentication token missing.');
    }

    // Verify token cryptographic signature and expiration
    const payload = TokenService.verifyAccessToken(token);

    // Verify user exists and is active in database
    const user = await authRepository.findUserById(payload.sub);
    if (!user || user.deletedAt) {
      throw ApiError.unauthorized('User associated with this token no longer exists.');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Your account has been deactivated. Access denied.');
    }

    // Attach decoded token and refreshed role/branch information to Express Request
    req.user = {
      ...payload,
      roleId: user.roleId ?? payload.roleId,
      branchId: user.branchId ?? payload.branchId,
    };

    next();
  },
);
