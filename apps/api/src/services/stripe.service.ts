import { stripe } from '@/config/stripe.js';
import { StripeError } from '@/utils/error.js';
import { logger } from '@/utils/logger.js';

/**
 * Stripe 服务
 */
export class StripeService {
  /**
   * 创建 Stripe 客户
   */
  async createCustomer(params: {
    email: string;
    name?: string;
    metadata?: Record<string, any>;
  }) {
    try {
      const customer = await stripe.customers.create({
        email: params.email,
        name: params.name,
        metadata: params.metadata,
      });

      logger.info({
        message: 'Stripe customer created',
        customerId: customer.id,
      });

      return customer;
    } catch (error: any) {
      logger.error({ message: 'Failed to create Stripe customer', error });
      throw new StripeError('Failed to create customer', error);
    }
  }

  /**
   * 获取 Stripe 客户
   */
  async getCustomer(customerId: string) {
    try {
      return await stripe.customers.retrieve(customerId);
    } catch (error: any) {
      logger.error({ message: 'Failed to retrieve Stripe customer', error });
      throw new StripeError('Failed to retrieve customer', error);
    }
  }

  /**
   * 创建支付意图
   */
  async createPaymentIntent(params: {
    amount: number;
    currency: string;
    customerId?: string;
    metadata?: Record<string, any>;
  }) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: params.amount,
        currency: params.currency,
        customer: params.customerId,
        metadata: params.metadata,
      });

      logger.info({
        message: 'Payment intent created',
        paymentIntentId: paymentIntent.id,
        amount: params.amount,
        currency: params.currency,
      });

      return paymentIntent;
    } catch (error: any) {
      logger.error({ message: 'Failed to create payment intent', error });
      throw new StripeError('Failed to create payment intent', error);
    }
  }

  /**
   * 确认支付意图
   */
  async confirmPaymentIntent(paymentIntentId: string) {
    try {
      const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId);

      logger.info({
        message: 'Payment intent confirmed',
        paymentIntentId,
        status: paymentIntent.status,
      });

      return paymentIntent;
    } catch (error: any) {
      logger.error({ message: 'Failed to confirm payment intent', error });
      throw new StripeError('Failed to confirm payment intent', error);
    }
  }

  /**
   * 创建订阅
   */
  async createSubscription(params: {
    customerId: string;
    priceId: string;
    quantity?: number;
    metadata?: Record<string, any>;
  }) {
    try {
      const subscription = await stripe.subscriptions.create({
        customer: params.customerId,
        items: [
          {
            price: params.priceId,
            quantity: params.quantity || 1,
          },
        ],
        metadata: params.metadata,
      });

      logger.info({
        message: 'Subscription created',
        subscriptionId: subscription.id,
        customerId: params.customerId,
      });

      return subscription;
    } catch (error: any) {
      logger.error({ message: 'Failed to create subscription', error });
      throw new StripeError('Failed to create subscription', error);
    }
  }

  /**
   * 取消订阅
   */
  async cancelSubscription(subscriptionId: string) {
    try {
      const subscription = await stripe.subscriptions.cancel(subscriptionId);

      logger.info({
        message: 'Subscription cancelled',
        subscriptionId,
      });

      return subscription;
    } catch (error: any) {
      logger.error({ message: 'Failed to cancel subscription', error });
      throw new StripeError('Failed to cancel subscription', error);
    }
  }

  /**
   * 创建退款
   */
  async createRefund(params: {
    paymentIntentId: string;
    amount?: number;
    reason?: string;
    metadata?: Record<string, any>;
  }) {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: params.paymentIntentId,
        amount: params.amount,
        reason: params.reason as any,
        metadata: params.metadata,
      });

      logger.info({
        message: 'Refund created',
        refundId: refund.id,
        paymentIntentId: params.paymentIntentId,
        amount: params.amount,
      });

      return refund;
    } catch (error: any) {
      logger.error({ message: 'Failed to create refund', error });
      throw new StripeError('Failed to create refund', error);
    }
  }

  /**
   * 创建发票
   */
  async createInvoice(params: {
    customerId: string;
    description?: string;
    metadata?: Record<string, any>;
  }) {
    try {
      const invoice = await stripe.invoices.create({
        customer: params.customerId,
        description: params.description,
        metadata: params.metadata,
      });

      logger.info({
        message: 'Invoice created',
        invoiceId: invoice.id,
        customerId: params.customerId,
      });

      return invoice;
    } catch (error: any) {
      logger.error({ message: 'Failed to create invoice', error });
      throw new StripeError('Failed to create invoice', error);
    }
  }

  /**
   * 验证 Webhook 签名
   */
  async constructWebhookEvent(payload: string, signature: string) {
    const { env } = await import('@/config/index.js');

    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }

    try {
      const event = stripe.webhooks.constructEvent(
        payload,
        signature,
        env.STRIPE_WEBHOOK_SECRET
      );

      return event;
    } catch (error: any) {
      logger.error({ message: 'Webhook signature verification failed', error });
      throw new StripeError('Invalid webhook signature', error);
    }
  }

  /**
   * 获取支付意图
   */
  async getPaymentIntent(paymentIntentId: string) {
    try {
      return await stripe.paymentIntents.retrieve(paymentIntentId);
    } catch (error: any) {
      logger.error({ message: 'Failed to retrieve payment intent', error });
      throw new StripeError('Failed to retrieve payment intent', error);
    }
  }
}

export const stripeService = new StripeService();
