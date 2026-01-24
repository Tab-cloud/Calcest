import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { env, connectDatabase, prisma } from './config';
import { requestLogger } from './middleware/logger';
import { errorHandler } from './middleware/error';
import { rateLimit } from './middleware/rate-limit';
import { setupRoutes } from './routes';
import { logger } from './utils/logger';

const app = new Hono();

// Global middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  exposeHeaders: ['X-Request-Id', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
}));

app.use('*', requestLogger);

// Rate limiting (skip for webhooks)
app.use('*', async (c, next) => {
  if (c.req.path.startsWith('/v1/webhooks')) {
    return next();
  }
  return rateLimit(c, next);
});

// Health check
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Setup API routes
setupRoutes(app);

// Error handling
app.onError(errorHandler);

// 404 handler
app.notFound((c) => {
  return c.json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${c.req.method} ${c.req.path} not found`,
    },
  }, 404);
});

// Start server
const port = parseInt(env.PORT);
const host = '0.0.0.0'; // Bind to all interfaces for external access

async function start() {
  try {
    await connectDatabase();
    logger.info(`Server starting on ${host}:${port}`);
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

start();

export default {
  port,
  hostname: host,
  fetch: app.fetch,
};
