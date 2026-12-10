// ============================================================
//  src/middlewares/auth.middleware.ts
//  Verifies JWT access token from Authorization header.
//  Attaches decoded payload to req.user.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { TokenService } from '../services/token.service';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Protects routes — requires a valid Bearer access token.
 *
 * Attach to any route that needs authentication:
 *   router.get('/profile', authenticate, controller)
 */
export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Authorization header missing or malformed');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw ApiError.unauthorized('Access token missing');
    }

    const payload = TokenService.verifyAccessToken(token);
    req.user = payload;

    next();
  },
);
