// ============================================================
//  src/services/token.service.ts
//  JWT sign / verify / refresh logic.
//  Referenced by express.d.ts, auth.middleware.ts, auth module.
// ============================================================

import jwt, { SignOptions } from 'jsonwebtoken';
import { APP_CONFIG } from '../config/app.config';
import { ApiError } from '../utils/ApiError';
import { TOKEN_TYPE } from '../utils/constants';

export interface JwtPayload {
  sub: string;          // userId
  email: string;
  roleId: string;
  branchId?: string;
  type: string;         // TOKEN_TYPE
  iat?: number;
  exp?: number;
}

export class TokenService {
  /**
   * Sign an access token (short-lived).
   */
  static signAccessToken(payload: Omit<JwtPayload, 'type' | 'iat' | 'exp'>): string {
    const opts: SignOptions = { expiresIn: APP_CONFIG.JWT.ACCESS_EXPIRES_IN as SignOptions['expiresIn'] };
    return jwt.sign(
      { ...payload, type: TOKEN_TYPE.ACCESS },
      APP_CONFIG.JWT.ACCESS_SECRET,
      opts,
    );
  }

  /**
   * Sign a refresh token (long-lived).
   */
  static signRefreshToken(payload: Omit<JwtPayload, 'type' | 'iat' | 'exp'>): string {
    const opts: SignOptions = { expiresIn: APP_CONFIG.JWT.REFRESH_EXPIRES_IN as SignOptions['expiresIn'] };
    return jwt.sign(
      { ...payload, type: TOKEN_TYPE.REFRESH },
      APP_CONFIG.JWT.REFRESH_SECRET,
      opts,
    );
  }

  /**
   * Verify an access token and return its payload.
   */
  static verifyAccessToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, APP_CONFIG.JWT.ACCESS_SECRET) as JwtPayload;
    } catch {
      throw ApiError.unauthorized('Invalid or expired access token');
    }
  }

  /**
   * Verify a refresh token and return its payload.
   */
  static verifyRefreshToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, APP_CONFIG.JWT.REFRESH_SECRET) as JwtPayload;
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }
  }

  /**
   * Decode token without verifying signature (for inspection).
   */
  static decode(token: string): JwtPayload | null {
    return jwt.decode(token) as JwtPayload | null;
  }
}
