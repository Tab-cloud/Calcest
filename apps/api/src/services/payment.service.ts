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

export async function createPayment(input: CreatePaymentInput): Promise<Order> {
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

  return order;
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

  return prisma.order.update({
    where: { id: orderId },
    data: {
      status: 'PAID',
      paidAt: new Date(),
    },
  });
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
