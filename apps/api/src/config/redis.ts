import Redis from 'ioredis';
import { env } from './env.js';

// 创建 Redis 客户端单例
let redis: Redis;

if (env.NODE_ENV === 'production') {
  redis = new Redis(env.REDIS_URL);
} else {
  if (!(global as any).__redis) {
    redis = new Redis(env.REDIS_URL, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });
    (global as any).__redis = redis;
  } else {
    redis = (global as any).__redis;
  }
}

// 优雅关闭
redis.on('close', () => {
  console.log('Redis connection closed');
});

export { redis };
