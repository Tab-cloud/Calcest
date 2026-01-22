import { Context, Next } from 'hono';
import { redis } from '@/config/index.js';
import { env } from '@/config/index.js';

/**
 * 限流中间件
 */
export async function rateLimit(c: Context, next: Next) {
  // 开发环境不启用限流
  if (env.NODE_ENV === 'development') {
    await next();
    return;
  }

  const identifier = c.req.header('X-API-Key') || c.req.header('x-forwarded-for') || 'unknown';
  const key = `rate_limit:${identifier}`;

  try {
    const current = await redis.incr(key);

    // 设置过期时间（1分钟）
    if (current === 1) {
      await redis.expire(key, 60);
    }

    // 获取限制
    const max = parseInt(env.RATE_LIMIT_MAX);

    if (current > max) {
      return c.json(
        {
          success: false,
          error: {
            message: 'Too many requests',
            code: 'RATE_LIMIT_EXCEEDED',
          },
        },
        429
      );
    }

    // 添加限流响应头
    c.header('X-RateLimit-Limit', max.toString());
    c.header('X-RateLimit-Remaining', Math.max(0, max - current).toString());
    c.header('X-RateLimit-Reset', (Math.floor(Date.now() / 1000) + 60).toString());

    await next();
  } catch (error) {
    // Redis 出错时不阻塞请求
    await next();
  }
}
