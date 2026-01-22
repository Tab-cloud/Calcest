import { prisma } from '@/config/database.js';
import { stripeService } from './stripe.service.js';
import { NotFoundError, ConflictError } from '@/utils/error.js';

/**
 * 订阅服务
 */
export class SubscriptionService {
  /**
   * 创建订阅
   */
  async createSubscription(params: {
    projectId: string;
    customerId: string;
    priceId: string;
    quantity?: number;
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

    // 检查是否已有活跃订阅
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        customerId: params.customerId,
        status: 'ACTIVE',
      },
    });

    if (existingSubscription) {
      throw new ConflictError('Customer already has an active subscription');
    }

    // 在 Stripe 中创建订阅
    const stripeSubscription = await stripeService.createSubscription({
      customerId: customer.stripeCustomerId,
      priceId: params.priceId,
      quantity: params.quantity || 1,
      metadata: {
        projectId: params.projectId,
        customerId: params.customerId,
        ...params.metadata,
      },
    });

    // 在数据库中创建订阅记录
    const subscription = await prisma.subscription.create({
      data: {
        projectId: params.projectId,
        customerId: params.customerId,
        stripeSubscriptionId: stripeSubscription.id,
        stripePriceId: params.priceId,
        status: this.mapStripeStatus(stripeSubscription.status),
        quantity: params.quantity || 1,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        trialStart: stripeSubscription.trial_start
          ? new Date(stripeSubscription.trial_start * 1000)
          : null,
        trialEnd: stripeSubscription.trial_end
          ? new Date(stripeSubscription.trial_end * 1000)
          : null,
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
        metadata: params.metadata,
      },
    });

    return subscription;
  }

  /**
   * 获取订阅详情
   */
  async getSubscription(id: string) {
    const subscription = await prisma.subscription.findUnique({
      where: { id },
      include: {
        customer: true,
        project: true,
      },
    });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    return subscription;
  }

  /**
   * 获取客户的订阅列表
   */
  async getCustomerSubscriptions(params: {
    projectId: string;
    customerId: string;
    status?: string;
  }) {
    const where: any = {
      projectId: params.projectId,
      customerId: params.customerId,
    };

    if (params.status) {
      where.status = params.status.toUpperCase();
    }

    const subscriptions = await prisma.subscription.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return subscriptions;
  }

  /**
   * 取消订阅
   */
  async cancelSubscription(id: string, cancelAtPeriodEnd: boolean = true) {
    const subscription = await prisma.subscription.findUnique({
      where: { id },
    });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (subscription.status === 'CANCELLED') {
      throw new ConflictError('Subscription is already cancelled');
    }

    // 在 Stripe 中取消订阅
    const stripeSubscription = await stripeService.cancelSubscription(
      subscription.stripeSubscriptionId
    );

    // 更新数据库中的订阅状态
    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        status: this.mapStripeStatus(stripeSubscription.status),
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
        canceledAt: stripeSubscription.canceled_at
          ? new Date(stripeSubscription.canceled_at * 1000)
          : new Date(),
      },
    });

    return updated;
  }

  /**
   * 更新订阅
   */
  async updateSubscription(id: string, params: {
    quantity?: number;
    priceId?: string;
  }) {
    const subscription = await prisma.subscription.findUnique({
      where: { id },
    });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    // TODO: 调用 Stripe API 更新订阅

    // 更新数据库
    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        quantity: params.quantity,
        stripePriceId: params.priceId,
      },
    });

    return updated;
  }

  /**
   * 处理订阅 Webhook 事件
   */
  async handleWebhookEvent(event: any) {
    switch (event.type) {
      case 'customer.subscription.created':
        await this.handleSubscriptionCreated(event.data.object);
        break;
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdated(event.data.object);
        break;
      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object);
        break;
      default:
        console.log(`Unhandled subscription event: ${event.type}`);
    }
  }

  /**
   * 处理订阅创建事件
   */
  private async handleSubscriptionCreated(stripeSubscription: any) {
    const subscription = await prisma.subscription.findUnique({
      where: { stripeSubscriptionId: stripeSubscription.id },
    });

    if (!subscription) {
      console.log('Subscription not found:', stripeSubscription.id);
      return;
    }

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: this.mapStripeStatus(stripeSubscription.status),
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      },
    });
  }

  /**
   * 处理订阅更新事件
   */
  private async handleSubscriptionUpdated(stripeSubscription: any) {
    const subscription = await prisma.subscription.findUnique({
      where: { stripeSubscriptionId: stripeSubscription.id },
    });

    if (!subscription) {
      console.log('Subscription not found:', stripeSubscription.id);
      return;
    }

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: this.mapStripeStatus(stripeSubscription.status),
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
      },
    });
  }

  /**
   * 处理订阅删除事件
   */
  private async handleSubscriptionDeleted(stripeSubscription: any) {
    const subscription = await prisma.subscription.findUnique({
      where: { stripeSubscriptionId: stripeSubscription.id },
    });

    if (!subscription) {
      console.log('Subscription not found:', stripeSubscription.id);
      return;
    }

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'CANCELLED',
        canceledAt: new Date(),
      },
    });
  }

  /**
   * 映射 Stripe 订阅状态到数据库状态
   */
  private mapStripeStatus(stripeStatus: string): string {
    const statusMap: Record<string, string> = {
      active: 'ACTIVE',
      past_due: 'PAST_DUE',
      canceled: 'CANCELLED',
      trialing: 'TRIALING',
      incomplete: 'INCOMPLETE',
      incomplete_expired: 'INCOMPLETE_EXPIRED',
      unpaid: 'UNPAID',
    };

    return statusMap[stripeStatus] || 'ACTIVE';
  }
}

export const subscriptionService = new SubscriptionService();
