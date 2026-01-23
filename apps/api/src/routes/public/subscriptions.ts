import { Hono } from 'hono';
import { z } from 'zod';
import { apiKeyAuth } from '../../middleware/auth';
import * as subscriptionService from '../../services/subscription.service';
import { paginationSchema } from '../../utils/pagination';

const subscriptions = new Hono();

subscriptions.use('/*', apiKeyAuth);

const createSubscriptionSchema = z.object({
  customerId: z.string().uuid(),
  productId: z.string().uuid(),
  currentPeriodStart: z.string().datetime().optional(),
  currentPeriodEnd: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
});

// Create subscription
subscriptions.post('/', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();
  const input = createSubscriptionSchema.parse(body);

  const subscription = await subscriptionService.createSubscription({
    projectId: project.id,
    customerId: input.customerId,
    productId: input.productId,
    currentPeriodStart: input.currentPeriodStart ? new Date(input.currentPeriodStart) : undefined,
    currentPeriodEnd: input.currentPeriodEnd ? new Date(input.currentPeriodEnd) : undefined,
    metadata: input.metadata,
  });

  return c.json({
    success: true,
    data: subscription,
  }, 201);
});

// List subscriptions
subscriptions.get('/', async (c) => {
  const project = c.get('project');
  const query = c.req.query();
  const params = paginationSchema.parse(query);

  const filters = {
    status: query.status as any,
    customerId: query.customerId,
    productId: query.productId,
  };

  const result = await subscriptionService.listSubscriptions(project.id, params, filters);

  return c.json({
    success: true,
    ...result,
  });
});

// Get subscription by ID
subscriptions.get('/:id', async (c) => {
  const project = c.get('project');
  const subscriptionId = c.req.param('id');

  const subscription = await subscriptionService.getSubscriptionById(project.id, subscriptionId);

  return c.json({
    success: true,
    data: subscription,
  });
});

// Cancel subscription
subscriptions.post('/:id/cancel', async (c) => {
  const project = c.get('project');
  const subscriptionId = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));

  const cancelAtPeriodEnd = body.cancelAtPeriodEnd ?? true;

  const subscription = await subscriptionService.cancelSubscription(
    project.id,
    subscriptionId,
    cancelAtPeriodEnd
  );

  return c.json({
    success: true,
    data: subscription,
  });
});

// Pause subscription
subscriptions.post('/:id/pause', async (c) => {
  const project = c.get('project');
  const subscriptionId = c.req.param('id');

  const subscription = await subscriptionService.pauseSubscription(project.id, subscriptionId);

  return c.json({
    success: true,
    data: subscription,
  });
});

// Resume subscription
subscriptions.post('/:id/resume', async (c) => {
  const project = c.get('project');
  const subscriptionId = c.req.param('id');

  const subscription = await subscriptionService.resumeSubscription(project.id, subscriptionId);

  return c.json({
    success: true,
    data: subscription,
  });
});

export default subscriptions;
