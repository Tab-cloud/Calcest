import { prisma } from '@/config/database.js';
import { stripeService } from './stripe.service.js';
import { NotFoundError, ValidationError } from '@/utils/error.js';
import { generateOrderNumber, formatAmountToCents } from '@/utils/format.js';

/**
 * 支付服务
 */
export class PaymentService {
  /**
   * 创建支付意图
   */
  async createPaymentIntent(params: {
    projectId: string;
    customerId: string;
    amount: number;
    currency: string;
    description?: string;
    metadata?: Record<string, any>;
  }) {
    // 验证客户是否存在
    const customer = await prisma.customer.findFirst({
      where: {
        id: params.customerId,
        projectId: params.projectId,
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // 转换金额为分
    const amountInCents = formatAmountToCents(params.amount, params.currency);

    // 在 Stripe 中创建支付意图
    const paymentIntent = await stripeService.createPaymentIntent({
      amount: amountInCents,
      currency: params.currency,
      customerId: customer.stripeCustomerId,
      metadata: {
        projectId: params.projectId,
        customerId: params.customerId,
        ...params.metadata,
      },
    });

    // 创建订单记录
    const order = await prisma.order.create({
      data: {
        projectId: params.projectId,
        customerId: params.customerId,
        stripePaymentIntentId: paymentIntent.id,
        orderNumber: generateOrderNumber(),
        amount: params.amount,
        currency: params.currency,
        status: 'PENDING',
        description: params.description,
        metadata: params.metadata,
      },
    });

    return {
      order,
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id,
      amount: params.amount,
      currency: params.currency,
    };
  }

  /**
   * 确认支付
   */
  async confirmPayment(paymentIntentId: string) {
    // 从 Stripe 获取支付意图
    const paymentIntent = await stripeService.getPaymentIntent(paymentIntentId);

    // 更新订单状态
    const order = await prisma.order.findUnique({
      where: { stripePaymentIntentId: paymentIntentId },
      include: { customer: true, project: true },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (paymentIntent.status === 'succeeded') {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          paidAt: new Date(),
          paymentMethod: paymentIntent.payment_method as string,
        },
      });

      // 创建交易记录
      await this.createTransaction({
        projectId: order.projectId,
        type: 'PAYMENT',
        stripeTransactionId: paymentIntent.id,
        amount: order.amount,
        currency: order.currency,
        status: 'succeeded',
        fee: paymentIntent.application_fee_amount
          ? Number(paymentIntent.application_fee_amount) / 100
          : 0,
        netAmount: order.amount,
        description: `Payment for order ${order.orderNumber}`,
      });
    }

    return {
      status: paymentIntent.status,
      order,
    };
  }

  /**
   * 获取支付状态
   */
  async getPaymentStatus(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    return order;
  }

  /**
   * 处理 Webhook 事件
   */
  async handleWebhookEvent(event: any) {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSucceeded(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed(event.data.object);
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        // 订阅事件由订阅服务处理
        const { subscriptionService } = await import('./subscription.service.js');
        await subscriptionService.handleWebhookEvent(event);
        break;
      case 'invoice.paid':
      case 'invoice.payment_failed':
        // 发票事件由发票服务处理
        const { invoiceService } = await import('./invoice.service.js');
        await invoiceService.handleWebhookEvent(event);
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }

  /**
   * 处理支付成功事件
   */
  private async handlePaymentSucceeded(paymentIntent: any) {
    const order = await prisma.order.findUnique({
      where: { stripePaymentIntentId: paymentIntent.id },
    });

    if (!order) {
      console.log('Order not found for payment intent:', paymentIntent.id);
      return;
    }

    if (order.status !== 'PAID') {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          paidAt: new Date(),
          paymentMethod: paymentIntent.payment_method,
        },
      });

      // 创建交易记录
      await this.createTransaction({
        projectId: order.projectId,
        type: 'PAYMENT',
        stripeTransactionId: paymentIntent.id,
        amount: order.amount,
        currency: order.currency,
        status: 'succeeded',
        netAmount: order.amount,
        description: `Payment for order ${order.orderNumber}`,
      });
    }
  }

  /**
   * 处理支付失败事件
   */
  private async handlePaymentFailed(paymentIntent: any) {
    const order = await prisma.order.findUnique({
      where: { stripePaymentIntentId: paymentIntent.id },
    });

    if (!order) {
      console.log('Order not found for payment intent:', paymentIntent.id);
      return;
    }

    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'FAILED',
      },
    });
  }

  /**
   * 创建交易记录
   */
  private async createTransaction(params: {
    projectId: string;
    type: 'PAYMENT' | 'REFUND' | 'TRANSFER' | 'ADJUSTMENT';
    stripeTransactionId: string;
    amount: number;
    currency: string;
    status: string;
    fee?: number;
    netAmount?: number;
    description?: string;
  }) {
    await prisma.transaction.create({
      data: params,
    });
  }
}

export const paymentService = new PaymentService();
