import { prisma } from '../config';
import { NotFoundError, BadRequestError } from '../utils/error';
import { PaginationParams, createPaginatedResult, getPaginationArgs, getOrderByArgs } from '../utils/pagination';
import { sendSubscriptionCreatedEmail, sendSubscriptionCanceledEmail } from './email.service';
import { logger } from '../utils/logger';
import type { Subscription, SubscriptionStatus, Prisma } from '@prisma/client';

export interface CreateSubscriptionInput {
  projectId: string;
  customerId: string;
  productId: string;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  metadata?: Record<string, unknown>;
}

export interface SubscriptionFilters {
  status?: SubscriptionStatus;
  customerId?: string;
  productId?: string;
}

export async function createSubscription(input: CreateSubscriptionInput): Promise<Subscription> {
  // Verify customer exists
  const customer = await prisma.customer.findFirst({
    where: {
      id: input.customerId,
      projectId: input.projectId,
    },
  });

  if (!customer) {
    throw new NotFoundError('Customer', input.customerId);
  }

  // Verify product exists and is recurring
  const product = await prisma.product.findFirst({
    where: {
      id: input.productId,
      projectId: input.projectId,
    },
  });

  if (!product) {
    throw new NotFoundError('Product', input.productId);
  }

  if (product.type !== 'RECURRING') {
    throw new BadRequestError('Product must be a recurring type for subscriptions');
  }

  const now = new Date();
  const periodEnd = new Date(now);

  // Calculate period end based on billing interval
  switch (product.interval) {
    case 'DAY':
      periodEnd.setDate(periodEnd.getDate() + 1);
      break;
    case 'WEEK':
      periodEnd.setDate(periodEnd.getDate() + 7);
      break;
    case 'MONTH':
      periodEnd.setMonth(periodEnd.getMonth() + 1);
      break;
    case 'YEAR':
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      break;
    default:
      periodEnd.setMonth(periodEnd.getMonth() + 1);
  }

  const subscription = await prisma.subscription.create({
    data: {
      projectId: input.projectId,
      customerId: input.customerId,
      productId: input.productId,
      status: 'ACTIVE',
      currentPeriodStart: input.currentPeriodStart || now,
      currentPeriodEnd: input.currentPeriodEnd || periodEnd,
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });

  // Send subscription created email
  if (customer.email) {
    const intervalLabels: Record<string, string> = {
      DAY: 'Day',
      WEEK: 'Week',
      MONTH: 'Month',
      YEAR: 'Year',
    };

    const formatCurrency = (amount: number, currency: string) => {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: currency,
      }).format(amount);
    };

    const formatDate = (date: Date) => {
      return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(date);
    };

    await sendSubscriptionCreatedEmail(customer.email, {
      customerName: customer.name || customer.email,
      planName: product.name,
      amount: formatCurrency(Number(product.price), product.currency),
      interval: intervalLabels[product.interval || 'MONTH'] || 'Month',
      nextBillingDate: formatDate(periodEnd),
    });
    logger.info('Subscription created email sent', { subscriptionId: subscription.id, email: customer.email });
  }

  return subscription;
}

export async function getSubscriptionById(projectId: string, subscriptionId: string): Promise<Subscription> {
  const subscription = await prisma.subscription.findFirst({
    where: {
      id: subscriptionId,
      projectId,
    },
    include: {
      customer: true,
      product: true,
      invoices: true,
    },
  });

  if (!subscription) {
    throw new NotFoundError('Subscription', subscriptionId);
  }

  return subscription;
}

export async function listSubscriptions(projectId: string, params: PaginationParams, filters?: SubscriptionFilters) {
  const where: Prisma.SubscriptionWhereInput = {
    projectId,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.customerId && { customerId: filters.customerId }),
    ...(filters?.productId && { productId: filters.productId }),
  };

  const [subscriptions, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      include: {
        customer: true,
        product: true,
      },
      ...getPaginationArgs(params),
      orderBy: getOrderByArgs(params),
    }),
    prisma.subscription.count({ where }),
  ]);

  return createPaginatedResult(subscriptions, total, params);
}

export async function cancelSubscription(
  projectId: string,
  subscriptionId: string,
  cancelAtPeriodEnd: boolean = true
): Promise<Subscription> {
  const subscription = await getSubscriptionById(projectId, subscriptionId);

  if (subscription.status === 'CANCELED') {
    throw new BadRequestError('Subscription is already canceled');
  }

  if (cancelAtPeriodEnd) {
    return prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        cancelAtPeriodEnd: true,
      },
    });
  }

  const updated = await prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      status: 'CANCELED',
      canceledAt: new Date(),
    },
    include: {
      customer: true,
      product: true,
    },
  });

  // Send cancellation email
  if (updated.customer?.email) {
    const formatDate = (date: Date) => {
      return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(date);
    };

    await sendSubscriptionCanceledEmail(updated.customer.email, {
      customerName: updated.customer.name || updated.customer.email,
      planName: updated.product?.name || 'Subscription',
      endDate: formatDate(new Date()),
    });
    logger.info('Subscription canceled email sent', { subscriptionId, email: updated.customer.email });
  }

  return updated;
}

export async function pauseSubscription(projectId: string, subscriptionId: string): Promise<Subscription> {
  const subscription = await getSubscriptionById(projectId, subscriptionId);

  if (subscription.status !== 'ACTIVE') {
    throw new BadRequestError(`Cannot pause subscription with status '${subscription.status}'`);
  }

  return prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      status: 'PAUSED',
    },
  });
}

export async function resumeSubscription(projectId: string, subscriptionId: string): Promise<Subscription> {
  const subscription = await getSubscriptionById(projectId, subscriptionId);

  if (subscription.status !== 'PAUSED') {
    throw new BadRequestError(`Cannot resume subscription with status '${subscription.status}'`);
  }

  return prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      status: 'ACTIVE',
    },
  });
}
