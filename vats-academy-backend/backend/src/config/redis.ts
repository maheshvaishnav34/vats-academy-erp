// ============================================================
//  src/config/redis.ts
//  ioredis client singleton with graceful connection handling.
//  Redis is optional — if unavailable, the app still starts.
// ============================================================

import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  db: env.REDIS_DB,
  lazyConnect: true,          // Don't connect immediately
  enableReadyCheck: true,
  maxRetriesPerRequest: 3,
  retryStrategy: (times: number): number | null => {
    if (times > 5) {
      logger.warn('Redis: max retries reached – disabling Redis for this session');
      return null; // Stop retrying
    }
    return Math.min(times * 200, 3000);
  },
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => logger.info('✅ Redis connected'));
redis.on('ready', () => logger.info('✅ Redis ready'));
redis.on('error', (err) => logger.warn(`⚠️  Redis error: ${err.message}`));
redis.on('close', () => logger.warn('⚠️  Redis connection closed'));

export const connectRedis = async (): Promise<void> => {
  try {
    await redis.connect();
  } catch (err) {
    logger.warn('⚠️  Redis unavailable – continuing without cache');
  }
};

export const disconnectRedis = async (): Promise<void> => {
  await redis.quit();
};
