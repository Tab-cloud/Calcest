import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { apiKeyAuth } from '@/middleware/auth.js';
import { paymentService } from '@/services/payment.service.js';

const payments = new Hono();

// 应用认证中间件
payments.use('*', apiKeyAuth);

/**
 * 创建支付意图
 */
payments.post(
  '/intents',
  zValidator(
    'json',
    z.object({
      customer_id: z.string().uuid(),
      amount: z.number().positive(),
      currency: z.string().min(3).max(3).default('usd'),
      description: z.string().optional(),
      metadata: z.record(z.any()).optional(),
    })
  ),
  async (c) => {
    const project = c.get('project');
    const body = c.req.valid('json');

    const result = await paymentService.createPaymentIntent({
      projectId: project.id,
      customerId: body.customer_id,
      amount: body.amount,
      currency: body.currency,
      description: body.description,
      metadata: body.metadata,
    });

    return c.json({
      success: true,
      data: result,
    });
  }
);

/**
 * 确认支付
 */
payments.post('/intents/:intent_id/confirm', async (c) => {
  const intentId = c.req.param('intent_id');
  const project = c.get('project');

  const result = await paymentService.confirmPayment(intentId);

  return c.json({
    success: true,
    data: result,
  });
});

/**
 * 获取支付状态
 */
payments.get('/intents/:intent_id', async (c) => {
  const intentId = c.req.param('intent_id');
  const project = c.get('project');

  const order = await paymentService.getPaymentStatus(intentId);

  return c.json({
    success: true,
    data: order,
  });
});

export default payments;
