// ============================================================
//  src/app.ts
//  Express application factory.
//  Registers all global middleware and the master router.
//  Does NOT start the HTTP server — that is server.ts's job.
// ============================================================

import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import { APP_CONFIG } from './config/app.config';
import { env } from './config/env';
import { apiRouter } from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { globalRateLimiter } from './middlewares/rateLimiter.middleware';
import { auditLogger } from './middlewares/audit.middleware';
import { morganStream } from './utils/logger';
import { ApiError } from './utils/ApiError';

export const createApp = (): Application => {
  const app = express();

  /* ─── Security headers ───────────────────────────── */
  app.use(helmet());

  /* ─── CORS ───────────────────────────────────────── */
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true);
        if (
          APP_CONFIG.ALLOWED_ORIGINS.includes(origin) ||
          origin.endsWith('.vercel.app')
        ) {
          return callback(null, true);
        }
        return callback(new Error(`CORS: origin "${origin}" is not allowed`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Branch-Id'],
    }),
  );

  /* ─── Body parsing ───────────────────────────────── */
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  /* ─── Compression ────────────────────────────────── */
  app.use(compression());

  /* ─── HTTP request logging ───────────────────────── */
  if (env.NODE_ENV !== 'test') {
    app.use(morgan('combined', { stream: morganStream }));
  }

  /* ─── Global rate limiting ───────────────────────── */
  app.use(globalRateLimiter);

  /* ─── Audit logging ──────────────────────────────── */
  app.use(auditLogger);

  /* ─── Trust proxy (for rate-limit behind Nginx) ─── */
  app.set('trust proxy', 1);

  /* ─── API routes ─────────────────────────────────── */
  app.use(APP_CONFIG.API_PREFIX, apiRouter);

  /* ─── Root ping ──────────────────────────────────── */
  app.get('/', (_req: Request, res: Response) => {
    res.json({ message: `${APP_CONFIG.APP_NAME} is running 🚀` });
  });

  /* ─── 404 handler ────────────────────────────────── */
  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(ApiError.notFound('The requested route does not exist'));
  });

  /* ─── Global error handler (must be last) ────────── */
  app.use(errorMiddleware);

  return app;
};
