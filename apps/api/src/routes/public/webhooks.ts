import { Hono } from 'hono';
import { stripeService } from '@/services/stripe.service.js';
import { paymentService } from '@/services/payment.service.js';

const webhooks = new Hono();

/**
 * Stripe Webhook
 */
webhooks.post('/stripe', async (c) => {
  const payload = await c.req.text();
  const signature = c.req.header('stripe-signature');

  if (!signature) {
    return c.json(
      {
        success: false,
        error: {
          message: 'No signature provided',
        },
      },
      401
    );
  }

  try {
    // 验证 webhook 签名
    const event = await stripeService.constructWebhookEvent(payload, signature);

    // 处理事件
    await paymentService.handleWebhookEvent(event);

    return c.json({
      success: true,
      message: 'Webhook received',
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: {
          message: error.message || 'Webhook processing failed',
        },
      },
      400
    );
  }
});

export default webhooks;
