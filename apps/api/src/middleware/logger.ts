import { Context, Next } from 'hono';
import { logger } from '../utils/logger';

export async function requestLogger(c: Context, next: Next) {
  const start = Date.now();
  const { method, path } = c.req;
  const requestId = crypto.randomUUID();

  c.res.headers.set('X-Request-Id', requestId);

  logger.info('Incoming request', {
    requestId,
    method,
    path,
    userAgent: c.req.header('User-Agent'),
  });

  await next();

  const duration = Date.now() - start;
  const status = c.res.status;

  logger.info('Request completed', {
    requestId,
    method,
    path,
    status,
    duration: `${duration}ms`,
  });
}
