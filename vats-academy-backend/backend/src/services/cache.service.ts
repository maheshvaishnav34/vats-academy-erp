// ============================================================
//  src/services/cache.service.ts
//  Redis get/set/del wrapper with JSON serialisation.
//  Falls back silently when Redis is unavailable.
// ============================================================

import { redis } from '../config/redis';
import { logger } from '../utils/logger';

export class CacheService {
  /**
   * Store a value in Redis with optional TTL (seconds).
   */
  static async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await redis.setex(key, ttlSeconds, serialized);
      } else {
        await redis.set(key, serialized);
      }
    } catch (err) {
      logger.warn(`Cache SET failed for key "${key}": ${(err as Error).message}`);
    }
  }

  /**
   * Retrieve a value from Redis. Returns null on miss or error.
   */
  static async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await redis.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch (err) {
      logger.warn(`Cache GET failed for key "${key}": ${(err as Error).message}`);
      return null;
    }
  }

  /**
   * Delete one or more keys from Redis.
   */
  static async del(...keys: string[]): Promise<void> {
    try {
      await redis.del(...keys);
    } catch (err) {
      logger.warn(`Cache DEL failed: ${(err as Error).message}`);
    }
  }

  /**
   * Delete all keys matching a pattern (e.g. "user:*").
   */
  static async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) await redis.del(...keys);
    } catch (err) {
      logger.warn(`Cache INVALIDATE failed for pattern "${pattern}": ${(err as Error).message}`);
    }
  }
}
