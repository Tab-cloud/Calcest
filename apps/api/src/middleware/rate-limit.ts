import { Context, Next } from 'hono';
import { checkRateLimit, env } from '../config';
import { RateLimitError } from '../utils/error';

export async function rateLimit(c: Context, next: Next) {
  const apiKey = c.req.header('X-API-Key');
  const ip = c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP') || 'unknown';

  // Use API key if present, otherwise use IP
  const identifier = apiKey || ip;
  const key = `rate_limit:${identifier}`;

  const max = parseInt(env.RATE_LIMIT_MAX);
  const windowMs = parseInt(env.RATE_LIMIT_WINDOW);

  const result = await checkRateLimit(key, max, windowMs);

  c.res.headers.set('X-RateLimit-Limit', max.toString());
  c.res.headers.set('X-RateLimit-Remaining', result.remaining.toString());
  c.res.headers.set('X-RateLimit-Reset', new Date(result.resetAt).toISOString());

  if (!result.allowed) {
    throw new RateLimitError(Math.ceil((result.resetAt - Date.now()) / 1000));
  }

  await next();
}
