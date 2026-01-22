import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger as pinoLogger } from 'hono/logger';
import { errorHandler } from '@/middleware/error.js';
import { requestLogger } from '@/middleware/logger.js';
import { rateLimit } from '@/middleware/rate-limit.js';

// 导入公共 API 路由
import customers from './public/customers.js';
import payments from './public/payments.js';
import subscriptions from './public/subscriptions.js';
import invoices from './public/invoices.js';
import refunds from './public/refunds.js';
import webhooks from './public/webhooks.js';

// 导入管理 API 路由
import auth from './admin/auth.js';
import dashboard from './admin/dashboard.js';
import adminRefunds from './admin/refunds.js';

const app = new Hono();

// 全局中间件
app.use('*', rateLimit);
app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  })
);
app.use('*', pinoLogger());
app.use('*', requestLogger);
app.use('*', errorHandler);

// 健康检查
app.get('/', (c) => {
  return c.json({
    name: 'Calcest API',
    version: '1.0.0',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (c) => {
  return c.json({
    status: 'ok',
  });
});

// API 路由
const api = new Hono();
const adminApi = new Hono();

// 公共 API 路由
api.route('/customers', customers);
api.route('/payments', payments);
api.route('/subscriptions', subscriptions);
api.route('/invoices', invoices);
api.route('/refunds', refunds);
api.route('/webhooks', webhooks);

// 管理 API 路由
adminApi.route('/auth', auth);
adminApi.route('/dashboard', dashboard);
adminApi.route('/refunds', adminRefunds);

app.route('/v1', api);
app.route('/admin', adminApi);

// 404 处理
app.notFound((c) => {
  return c.json(
    {
      success: false,
      error: {
        message: 'Not found',
      },
    },
    404
  );
});

export default app;
