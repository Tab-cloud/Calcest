import { prisma } from '../config';
import { NotFoundError, BadRequestError } from '../utils/error';
import { generateRefundNo } from '../utils/crypto';
import { PaginationParams, createPaginatedResult, getPaginationArgs, getOrderByArgs } from '../utils/pagination';
import { sendRefundProcessedEmail } from './email.service';
import { logger } from '../utils/logger';
import type { Refund, RefundStatus, Prisma } from '@prisma/client';

export interface CreateRefundInput {
  projectId: string;
  orderId: string;
  amount: number;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export interface RefundFilters {
  status?: RefundStatus;
  customerId?: string;
  orderId?: string;
  startDate?: Date;
  endDate?: Date;
}

export async function createRefund(input: CreateRefundInput): Promise<Refund> {
  // Verify order exists and belongs to project
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      projectId: input.projectId,
    },
    include: {
      refunds: true,
    },
  });

  if (!order) {
    throw new NotFoundError('Order', input.orderId);
  }

  // Check order status
  if (!['PAID', 'PARTIALLY_REFUNDED'].includes(order.status)) {
    throw new BadRequestError(`Cannot refund order with status '${order.status}'`);
  }

  // Calculate total refunded amount
  const totalRefunded = order.refunds
    .filter(r => r.status === 'SUCCEEDED')
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const availableForRefund = Number(order.amount) - totalRefunded;

  if (input.amount > availableForRefund) {
    throw new BadRequestError(
      `Refund amount (${input.amount}) exceeds available amount (${availableForRefund})`
    );
  }

  const refund = await prisma.refund.create({
    data: {
      projectId: input.projectId,
      customerId: order.customerId,
      orderId: input.orderId,
      refundNo: generateRefundNo(),
      amount: input.amount,
      currency: order.currency,
      reason: input.reason,
      status: 'PENDING',
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });

  return refund;
}

export async function getRefundById(projectId: string, refundId: string): Promise<Refund> {
  const refund = await prisma.refund.findFirst({
    where: {
      id: refundId,
      projectId,
    },
    include: {
      customer: true,
      order: true,
    },
  });

  if (!refund) {
    throw new NotFoundError('Refund', refundId);
  }

  return refund;
}

export async function getRefundByNo(projectId: string, refundNo: string): Promise<Refund> {
  const refund = await prisma.refund.findFirst({
    where: {
      refundNo,
      projectId,
    },
    include: {
      customer: true,
      order: true,
    },
  });

  if (!refund) {
    throw new NotFoundError('Refund', refundNo);
  }

  return refund;
}

export async function listRefunds(projectId: string, params: PaginationParams, filters?: RefundFilters) {
  const where: Prisma.RefundWhereInput = {
    projectId,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.customerId && { customerId: filters.customerId }),
    ...(filters?.orderId && { orderId: filters.orderId }),
    ...(filters?.startDate || filters?.endDate) && {
      createdAt: {
        ...(filters?.startDate && { gte: filters.startDate }),
        ...(filters?.endDate && { lte: filters.endDate }),
      },
    },
  };

  const [refunds, total] = await Promise.all([
    prisma.refund.findMany({
      where,
      include: {
        customer: true,
        order: true,
      },
      ...getPaginationArgs(params),
      orderBy: getOrderByArgs(params),
    }),
    prisma.refund.count({ where }),
  ]);

  return createPaginatedResult(refunds, total, params);
}

export async function processRefund(projectId: string, refundId: string): Promise<Refund> {
  const refund = await getRefundById(projectId, refundId);

  if (refund.status !== 'PENDING') {
    throw new BadRequestError(`Cannot process refund with status '${refund.status}'`);
  }

  // Start processing
  await prisma.refund.update({
    where: { id: refundId },
    data: { status: 'PROCESSING' },
  });

  // In production, this would integrate with payment provider
  // For now, we'll mark it as succeeded directly

  const updatedRefund = await prisma.refund.update({
    where: { id: refundId },
    data: {
      status: 'SUCCEEDED',
      processedAt: new Date(),
    },
  });

  // Update order status
  const order = await prisma.order.findUnique({
    where: { id: refund.orderId },
    include: { refunds: true },
  });

  if (order) {
    const totalRefunded = order.refunds
      .filter(r => r.status === 'SUCCEEDED')
      .reduce((sum, r) => sum + Number(r.amount), 0);

    const newStatus = totalRefunded >= Number(order.amount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    await prisma.order.update({
      where: { id: order.id },
      data: { status: newStatus },
    });
  }

  // Create transaction record
  await prisma.transaction.create({
    data: {
      projectId,
      customerId: refund.customerId,
      orderId: refund.orderId,
      type: 'REFUND',
      amount: -Number(refund.amount),
      currency: refund.currency,
      description: `Refund ${refund.refundNo}`,
    },
  });

  // Send refund processed email
  const customer = await prisma.customer.findUnique({
    where: { id: refund.customerId },
  });

  if (customer?.email) {
    const formatCurrency = (amount: number, currency: string) => {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: currency,
      }).format(amount);
    };

    await sendRefundProcessedEmail(customer.email, {
      customerName: customer.name || customer.email,
      amount: formatCurrency(Number(refund.amount), refund.currency),
      refundNo: refund.refundNo,
      orderNo: order?.orderNo || '',
      reason: refund.reason || undefined,
    });
    logger.info('Refund processed email sent', { refundId, email: customer.email });
  }

  return updatedRefund;
}

export async function cancelRefund(projectId: string, refundId: string): Promise<Refund> {
  const refund = await getRefundById(projectId, refundId);

  if (refund.status !== 'PENDING') {
    throw new BadRequestError(`Cannot cancel refund with status '${refund.status}'`);
  }

  return prisma.refund.update({
    where: { id: refundId },
    data: { status: 'CANCELED' },
  });
}
