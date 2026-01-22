import { Context, Next } from 'hono';
import { logger } from '@/utils/logger.js';

/**
 * 请求日志中间件
 */
export async function requestLogger(c: Context, next: Next) {
  const start = Date.now();

  logger.info({
    message: 'Incoming request',
    method: c.req.method,
    url: c.req.url,
    headers: c.req.header(),
  });

  await next();

  const duration = Date.now() - start;

  logger.info({
    message: 'Request completed',
    method: c.req.method,
    url: c.req.url,
    status: c.res.status,
    duration: `${duration}ms`,
  });
}
