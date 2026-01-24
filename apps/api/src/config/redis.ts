import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

let redis: Redis | null = null;

export function getRedis(): Redis {
  if (!redis) {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 3) {
          logger.error('Redis connection failed after 3 retries');
          return null;
        }
        return Math.min(times * 200, 2000);
      },
    });

    redis.on('connect', () => {
      logger.info('Redis connected successfully');
    });

    redis.on('error', (error) => {
      logger.error('Redis error:', error.message);
    });
  }
  return redis;
}

export async function disconnectRedis() {
  if (redis) {
    await redis.quit();
    redis = null;
    logger.info('Redis disconnected');
  }
}

// Rate limiting helpers
export async function checkRateLimit(key: string, max: number, windowMs: number): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const r = getRedis();
  const now = Date.now();
  const windowStart = now - windowMs;

  // Remove old entries
  await r.zremrangebyscore(key, 0, windowStart);

  // Count current entries
  const count = await r.zcard(key);

  if (count >= max) {
    const oldestEntry = await r.zrange(key, 0, 0, 'WITHSCORES');
    const resetAt = oldestEntry.length >= 2 ? parseInt(oldestEntry[1]) + windowMs : now + windowMs;
    return { allowed: false, remaining: 0, resetAt };
  }

  // Add new entry
  await r.zadd(key, now, `${now}-${Math.random()}`);
  await r.expire(key, Math.ceil(windowMs / 1000));

  return { allowed: true, remaining: max - count - 1, resetAt: now + windowMs };
}
