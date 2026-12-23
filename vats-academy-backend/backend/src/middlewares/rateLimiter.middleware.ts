// ============================================================
//  src/middlewares/rateLimiter.middleware.ts
//  Express-rate-limit configuration.
//  Applied globally in app.ts; stricter limits on auth routes.
// ============================================================

import rateLimit from 'express-rate-limit';
import { APP_CONFIG } from '../config/app.config';
import { ApiError } from '../utils/ApiError';

/* ─── Global rate limiter ─────────────────────────────── */
export const globalRateLimiter = rateLimit({
  windowMs: APP_CONFIG.RATE_LIMIT.WINDOW_MS,
  max: APP_CONFIG.RATE_LIMIT.MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env['NODE_ENV'] === 'test',
  handler: (_req, _res, next) => {
    next(ApiError.tooMany('Too many requests — please try again later'));
  },
});

/* ─── Strict limiter for auth endpoints ───────────────── */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                  // 200 login attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env['NODE_ENV'] === 'test',
  handler: (_req, _res, next) => {
    next(ApiError.tooMany('Too many login attempts — please try again in 15 minutes'));
  },
});
