// ============================================================
//  src/server.ts
//  HTTP server entry point.
//  Connects to DB, Redis, then starts listening.
// ============================================================

import { createApp } from './app';
import { APP_CONFIG } from './config/app.config';
import { prisma, disconnectDatabase } from './config/database';
import { connectRedis, disconnectRedis } from './config/redis';
import { logger } from './utils/logger';

const bootstrap = async (): Promise<void> => {
  /* ─── 1. Connect to MySQL via Prisma ─────────────── */
  try {
    await prisma.$connect();
    logger.info('✅ Database (MySQL) connected via Prisma');
  } catch (err) {
    logger.error('❌ Database connection failed', err);
    process.exit(1);
  }

  /* ─── 2. Connect to Redis (optional) ────────────── */
  await connectRedis();

  /* ─── 3. Create Express app ──────────────────────── */
  const app = createApp();

  /* ─── 4. Start HTTP server ───────────────────────── */
  const server = app.listen(APP_CONFIG.PORT, () => {
    logger.info(`
╔══════════════════════════════════════════════╗
║        🎓 VATS ACADEMY BACKEND API           ║
╠══════════════════════════════════════════════╣
║  Status  : Running                           ║
║  Port    : ${String(APP_CONFIG.PORT).padEnd(34)}║
║  Env     : ${APP_CONFIG.NODE_ENV.padEnd(34)}║
║  Prefix  : ${APP_CONFIG.API_PREFIX.padEnd(34)}║
╚══════════════════════════════════════════════╝
    `);
  });

  /* ─── 5. Graceful shutdown ───────────────────────── */
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`\n🛑 ${signal} received — shutting down gracefully...`);

    server.close(async () => {
      await disconnectDatabase();
      await disconnectRedis();
      logger.info('✅ Server closed cleanly');
      process.exit(0);
    });

    // Force exit after 10s if something hangs
    setTimeout(() => {
      logger.error('⚠️  Forced exit after 10s timeout');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  /* ─── 6. Unhandled rejection guard ──────────────── */
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection:', reason);
    // Don't crash in development — just log
    if (APP_CONFIG.IS_PRODUCTION) process.exit(1);
  });

  process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception:', err);
    process.exit(1);
  });
};

bootstrap();
