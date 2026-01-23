import { Hono } from 'hono';

// Public API routes
import customers from './public/customers';
import payments from './public/payments';
import subscriptions from './public/subscriptions';
import invoices from './public/invoices';
import refunds from './public/refunds';
import webhooks from './public/webhooks';

// Admin routes
import adminAuth from './admin/auth';
import adminDashboard from './admin/dashboard';
import adminOrders from './admin/orders';
import adminRefunds from './admin/refunds';
import adminSettings from './admin/settings';

export function setupRoutes(app: Hono) {
  // Public API routes (v1)
  const v1 = new Hono();
  v1.route('/customers', customers);
  v1.route('/payments', payments);
  v1.route('/subscriptions', subscriptions);
  v1.route('/invoices', invoices);
  v1.route('/refunds', refunds);
  v1.route('/webhooks', webhooks);

  app.route('/v1', v1);

  // Admin routes
  const admin = new Hono();
  admin.route('/auth', adminAuth);
  admin.route('/dashboard', adminDashboard);
  admin.route('/orders', adminOrders);
  admin.route('/refunds', adminRefunds);
  admin.route('/settings', adminSettings);

  app.route('/admin', admin);
}
