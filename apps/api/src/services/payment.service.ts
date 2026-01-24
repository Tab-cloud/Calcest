import { prisma } from '../config';
import { NotFoundError, BadRequestError } from '../utils/error';
import { generateOrderNo } from '../utils/crypto';
import { PaginationParams, createPaginatedResult, getPaginationArgs, getOrderByArgs } from '../utils/pagination';
import * as stripeService from './stripe.service';
import type { Order, OrderStatus, Prisma } from '@prisma/client';

export interface CreatePaymentInput {
  projectId: string;
  customerId: string;
  productId?: string;
  amount: number;
  currency?: string;
  paymentMethod?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentFilters {
  status?: OrderStatus;
  customerId?: string;
  productId?: string;
  startDate?: Date;
  endDate?: Date;
}

export async function createPayment(input: CreatePaymentInput): Promise<Order & { clientSecret?: string; stripePaymentIntentId?: string }> {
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

  // Verify product if provided
  if (input.productId) {
    const product = await prisma.product.findFirst({
      where: {
        id: input.productId,
        projectId: input.projectId,
      },
    });

    if (!product) {
      throw new NotFoundError('Product', input.productId);
    }
  }

  // Create Stripe PaymentIntent if Stripe is enabled
  let stripePaymentIntentId: string | undefined;
  let clientSecret: string | undefined;

  const stripeIntent = await stripeService.createPaymentIntent(
    input.amount,
    input.currency || 'CNY',
    customer.stripeId || undefined,
    {
      orderId: 'pending',
      projectId: input.projectId,
      customerId: input.customerId,
      ...(input.metadata as Record<string, string> || {}),
    }
  );

  if (stripeIntent) {
    stripePaymentIntentId = stripeIntent.id;
    clientSecret = stripeIntent.client_secret;
  }

  const order = await prisma.order.create({
    data: {
      projectId: input.projectId,
      customerId: input.customerId,
      productId: input.productId,
      orderNo: generateOrderNo(),
      amount: input.amount,
      currency: input.currency || 'CNY',
      paymentMethod: input.paymentMethod,
      status: 'PENDING',
      stripePaymentIntentId,
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });

  // Create transaction record
  await prisma.transaction.create({
    data: {
      projectId: input.projectId,
      customerId: input.customerId,
      orderId: order.id,
      type: 'PAYMENT',
      amount: input.amount,
      currency: input.currency || 'CNY',
      description: `Payment for order ${order.orderNo}`,
    },
  });

  return {
    ...order,
    clientSecret,
    stripePaymentIntentId,
  };
}

export async function getPaymentById(projectId: string, orderId: string): Promise<Order> {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      projectId,
    },
    include: {
      customer: true,
      product: true,
      refunds: true,
    },
  });

  if (!order) {
    throw new NotFoundError('Payment', orderId);
  }

  return order;
}

export async function getPaymentByOrderNo(projectId: string, orderNo: string): Promise<Order> {
  const order = await prisma.order.findFirst({
    where: {
      orderNo,
      projectId,
    },
    include: {
      customer: true,
      product: true,
      refunds: true,
    },
  });

  if (!order) {
    throw new NotFoundError('Payment', orderNo);
  }

  return order;
}

export async function listPayments(projectId: string, params: PaginationParams, filters?: PaymentFilters) {
  const where: Prisma.OrderWhereInput = {
    projectId,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.customerId && { customerId: filters.customerId }),
    ...(filters?.productId && { productId: filters.productId }),
    ...(filters?.startDate || filters?.endDate) && {
      createdAt: {
        ...(filters?.startDate && { gte: filters.startDate }),
        ...(filters?.endDate && { lte: filters.endDate }),
      },
    },
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: true,
        product: true,
      },
      ...getPaginationArgs(params),
      orderBy: getOrderByArgs(params),
    }),
    prisma.order.count({ where }),
  ]);

  return createPaginatedResult(orders, total, params);
}

export async function confirmPayment(projectId: string, orderId: string): Promise<Order> {
  const order = await getPaymentById(projectId, orderId);

  if (order.status !== 'PENDING') {
    throw new BadRequestError(`Cannot confirm payment with status '${order.status}'`);
  }

  // If Stripe PaymentIntent exists, verify payment status
  if (order.stripePaymentIntentId) {
    const stripeIntent = await stripeService.getPaymentIntent(order.stripePaymentIntentId);

    if (stripeIntent) {
      if (stripeIntent.status === 'succeeded') {
        // Payment succeeded in Stripe, update order status
        return prisma.order.update({
          where: { id: orderId },
          data: {
            status: 'PAID',
            paidAt: new Date(),
          },
        });
      } else if (stripeIntent.status === 'requires_payment_method' ||
                 stripeIntent.status === 'requires_confirmation' ||
                 stripeIntent.status === 'requires_action') {
        // Payment requires further action from client
        throw new BadRequestError(
          `Payment requires further action. Stripe status: ${stripeIntent.status}`
        );
      } else if (stripeIntent.status === 'canceled') {
        // Payment was canceled
        return prisma.order.update({
          where: { id: orderId },
          data: {
            status: 'CANCELED',
          },
        });
      } else {
        // Payment failed or still processing
        throw new BadRequestError(
          `Payment not successful. Stripe status: ${stripeIntent.status}`
        );
      }
    }
  }

  // If no Stripe PaymentIntent, this is a test/manual payment
  throw new BadRequestError(
    'Cannot confirm payment without Stripe PaymentIntent. ' +
    'Please use Stripe to process the payment.'
  );
}

export async function cancelPayment(projectId: string, orderId: string): Promise<Order> {
  const order = await getPaymentById(projectId, orderId);

  if (order.status !== 'PENDING') {
    throw new BadRequestError(`Cannot cancel payment with status '${order.status}'`);
  }

  return prisma.order.update({
    where: { id: orderId },
    data: {
      status: 'CANCELED',
    },
  });
}

// Create Checkout Session for Stripe hosted payment page
export async function createCheckoutSession(
  input: CreatePaymentInput & {
    successUrl: string;
    cancelUrl: string;
    projectUrl?: string; // Project's main URL (webhookUrl)
  }
): Promise<{ checkoutUrl?: string; sessionId?: string }> {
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

  // Verify product if provided
  if (input.productId) {
    const product = await prisma.product.findFirst({
      where: {
        id: input.productId,
        projectId: input.projectId,
      },
    });

    if (!product) {
      throw new NotFoundError('Product', input.productId);
    }
  }

  // Get project to fetch webhookUrl (the actual project homepage)
  const project = await prisma.project.findUnique({
    where: { id: input.projectId },
    select: { webhookUrl: true },
  });

  const projectHomepageUrl = project?.webhookUrl || input.projectUrl || 'https://getaizest.com/';

  // Append projectUrl as query parameter to success URL
  const successUrlWithParam = new URL(input.successUrl);
  successUrlWithParam.searchParams.set('projectUrl', projectHomepageUrl);

  // Create Stripe Checkout Session
  const session = await stripeService.createCheckoutSession(
    successUrlWithParam.toString(),
    input.cancelUrl,
    input.amount,
    input.currency || 'CNY',
    customer.stripeId || undefined,
    {
      projectId: input.projectId,
      customerId: input.customerId,
      productId: input.productId || '',
      projectUrl: projectHomepageUrl, // Store actual Project homepage URL in metadata
      description: input.metadata?.description as string || 'Payment',
      ...(input.metadata as Record<string, string> || {}),
    }
  );

  if (!session) {
    throw new BadRequestError('Failed to create Stripe Checkout Session. Stripe may not be configured.');
  }

  // Create order with checkout session info
  const order = await prisma.order.create({
    data: {
      projectId: input.projectId,
      customerId: input.customerId,
      productId: input.productId,
      orderNo: generateOrderNo(),
      amount: input.amount,
      currency: input.currency || 'CNY',
      paymentMethod: input.paymentMethod,
      status: 'PENDING',
      stripeCheckoutSessionId: session.id,
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });

  // Create transaction record
  await prisma.transaction.create({
    data: {
      projectId: input.projectId,
      customerId: input.customerId,
      orderId: order.id,
      type: 'PAYMENT',
      amount: input.amount,
      currency: input.currency || 'CNY',
      description: `Checkout payment for customer ${customer.email}`,
    },
  });

  return {
    checkoutUrl: session.url,  // Redirect user to this URL
    sessionId: session.id,
    orderId: order.id,
    orderNo: order.orderNo,
  };
}
