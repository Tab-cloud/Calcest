import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { apiKeyAuth } from '@/middleware/auth.js';
import { subscriptionService } from '@/services/subscription.service.js';

const subscriptions = new Hono();

// 应用认证中间件
subscriptions.use('*', apiKeyAuth);

/**
 * 创建订阅
 */
subscriptions.post(
  '/',
  zValidator(
    'json',
    z.object({
      customer_id: z.string().uuid(),
      price_id: z.string().min(1),
      quantity: z.number().int().positive().optional(),
      metadata: z.record(z.any()).optional(),
    })
  ),
  async (c) => {
    const project = c.get('project');
    const body = c.req.valid('json');

    const subscription = await subscriptionService.createSubscription({
      projectId: project.id,
      customerId: body.customer_id,
      priceId: body.price_id,
      quantity: body.quantity,
      metadata: body.metadata,
    });

    return c.json({
      success: true,
      data: subscription,
    });
  }
);

/**
 * 获取订阅列表
 */
subscriptions.get('/', async (c) => {
  const project = c.get('project');
  const customerId = c.req.query('customer_id');
  const status = c.req.query('status');

  if (!customerId) {
    return c.json(
      {
        success: false,
        error: {
          message: 'customer_id is required',
        },
      },
      400
    );
  }

  const subscriptions = await subscriptionService.getCustomerSubscriptions({
    projectId: project.id,
    customerId,
    status,
  });

  return c.json({
    success: true,
    data: subscriptions,
  });
});

/**
 * 获取订阅详情
 */
subscriptions.get('/:id', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const subscription = await subscriptionService.getSubscription(id);

  // 验证订阅是否属于该项目
  if (subscription.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Subscription not found',
        },
      },
      404
    );
  }

  return c.json({
    success: true,
    data: subscription,
  });
});

/**
 * 取消订阅
 */
subscriptions.post(
  '/:id/cancel',
  zValidator(
    'json',
    z.object({
      cancel_at_period_end: z.boolean().optional(),
    })
  ),
  async (c) => {
    const id = c.req.param('id');
    const project = c.get('project');
    const body = c.req.valid('json');

    const subscription = await subscriptionService.getSubscription(id);

    // 验证订阅是否属于该项目
    if (subscription.projectId !== project.id) {
      return c.json(
        {
          success: false,
          error: {
            message: 'Subscription not found',
          },
        },
        404
      );
    }

    const updated = await subscriptionService.cancelSubscription(
      id,
      body.cancel_at_period_end ?? true
    );

    return c.json({
      success: true,
      data: updated,
    });
  }
);

/**
 * 更新订阅
 */
subscriptions.put(
  '/:id',
  zValidator(
    'json',
    z.object({
      quantity: z.number().int().positive().optional(),
      price_id: z.string().optional(),
    })
  ),
  async (c) => {
    const id = c.req.param('id');
    const project = c.get('project');
    const body = c.req.valid('json');

    const subscription = await subscriptionService.getSubscription(id);

    // 验证订阅是否属于该项目
    if (subscription.projectId !== project.id) {
      return c.json(
        {
          success: false,
          error: {
            message: 'Subscription not found',
          },
        },
        404
      );
    }

    const updated = await subscriptionService.updateSubscription(id, {
      quantity: body.quantity,
      priceId: body.price_id,
    });

    return c.json({
      success: true,
      data: updated,
    });
  }
);

export default subscriptions;
