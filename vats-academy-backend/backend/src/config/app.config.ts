// ============================================================
//  src/config/app.config.ts
//  Centralised application-level constants.
//  Derived from validated env — do NOT use process.env here.
// ============================================================

import { env } from './env';

export const APP_CONFIG = {
  /* ─── Server ─────────────────────────────────────── */
  PORT: env.PORT,
  NODE_ENV: env.NODE_ENV,
  API_PREFIX: `/api/${env.API_VERSION}`,
  APP_NAME: env.APP_NAME,
  IS_PRODUCTION: env.NODE_ENV === 'production',
  IS_DEVELOPMENT: env.NODE_ENV === 'development',
  IS_TEST: env.NODE_ENV === 'test',

  /* ─── CORS ───────────────────────────────────────── */
  ALLOWED_ORIGINS: env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()),

  /* ─── JWT ────────────────────────────────────────── */
  JWT: {
    ACCESS_SECRET: env.JWT_ACCESS_SECRET,
    REFRESH_SECRET: env.JWT_REFRESH_SECRET,
    ACCESS_EXPIRES_IN: env.JWT_ACCESS_EXPIRES_IN,
    REFRESH_EXPIRES_IN: env.JWT_REFRESH_EXPIRES_IN,
  },

  /* ─── Rate Limiting ──────────────────────────────── */
  RATE_LIMIT: {
    WINDOW_MS: env.RATE_LIMIT_WINDOW_MS,
    MAX: env.RATE_LIMIT_MAX,
  },

  /* ─── File Uploads ───────────────────────────────── */
  UPLOAD: {
    DIR: env.UPLOAD_DIR,
    MAX_SIZE_BYTES: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    ALLOWED_MIME_TYPES: env.ALLOWED_MIME_TYPES.split(',').map((m) => m.trim()),
  },

  /* ─── Pagination ─────────────────────────────────── */
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
  },

  /* ─── Bcrypt ─────────────────────────────────────── */
  BCRYPT_ROUNDS: 12,

  /* ─── Cookie ─────────────────────────────────────── */
  COOKIE: {
    HTTP_ONLY: true,
    SECURE: env.NODE_ENV === 'production',
    SAME_SITE: 'strict' as const,
    MAX_AGE_REFRESH: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  },
} as const;
