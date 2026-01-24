import { prisma } from '../config';
import { NotFoundError, BadRequestError } from '../utils/error';
import { generateInvoiceNo } from '../utils/crypto';
import { PaginationParams, createPaginatedResult, getPaginationArgs, getOrderByArgs } from '../utils/pagination';
import { sendInvoiceEmail } from './email.service';
import { logger } from '../utils/logger';
import type { Invoice, InvoiceStatus, Prisma } from '@prisma/client';

export interface CreateInvoiceInput {
  projectId: string;
  customerId: string;
  orderId?: string;
  subscriptionId?: string;
  amount: number;
  currency?: string;
  dueDate?: Date;
  metadata?: Record<string, unknown>;
}

export interface InvoiceFilters {
  status?: InvoiceStatus;
  customerId?: string;
  subscriptionId?: string;
  startDate?: Date;
  endDate?: Date;
}

export async function createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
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

  // Verify order if provided
  if (input.orderId) {
    const order = await prisma.order.findFirst({
      where: {
        id: input.orderId,
        projectId: input.projectId,
      },
    });

    if (!order) {
      throw new NotFoundError('Order', input.orderId);
    }

    // Check if invoice already exists for this order
    const existingInvoice = await prisma.invoice.findUnique({
      where: { orderId: input.orderId },
    });

    if (existingInvoice) {
      throw new BadRequestError('Invoice already exists for this order');
    }
  }

  // Verify subscription if provided
  if (input.subscriptionId) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: input.subscriptionId,
        projectId: input.projectId,
      },
    });

    if (!subscription) {
      throw new NotFoundError('Subscription', input.subscriptionId);
    }
  }

  return prisma.invoice.create({
    data: {
      projectId: input.projectId,
      customerId: input.customerId,
      orderId: input.orderId,
      subscriptionId: input.subscriptionId,
      invoiceNo: generateInvoiceNo(),
      amount: input.amount,
      currency: input.currency || 'CNY',
      status: 'DRAFT',
      dueDate: input.dueDate,
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });
}

export async function getInvoiceById(projectId: string, invoiceId: string): Promise<Invoice> {
  const invoice = await prisma.invoice.findFirst({
    where: {
      id: invoiceId,
      projectId,
    },
    include: {
      customer: true,
      order: true,
      subscription: true,
    },
  });

  if (!invoice) {
    throw new NotFoundError('Invoice', invoiceId);
  }

  return invoice;
}

export async function getInvoiceByNo(projectId: string, invoiceNo: string): Promise<Invoice> {
  const invoice = await prisma.invoice.findFirst({
    where: {
      invoiceNo,
      projectId,
    },
    include: {
      customer: true,
      order: true,
      subscription: true,
    },
  });

  if (!invoice) {
    throw new NotFoundError('Invoice', invoiceNo);
  }

  return invoice;
}

export async function listInvoices(projectId: string, params: PaginationParams, filters?: InvoiceFilters) {
  const where: Prisma.InvoiceWhereInput = {
    projectId,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.customerId && { customerId: filters.customerId }),
    ...(filters?.subscriptionId && { subscriptionId: filters.subscriptionId }),
    ...(filters?.startDate || filters?.endDate) && {
      createdAt: {
        ...(filters?.startDate && { gte: filters.startDate }),
        ...(filters?.endDate && { lte: filters.endDate }),
      },
    },
  };

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        customer: true,
      },
      ...getPaginationArgs(params),
      orderBy: getOrderByArgs(params),
    }),
    prisma.invoice.count({ where }),
  ]);

  return createPaginatedResult(invoices, total, params);
}

export async function finalizeInvoice(projectId: string, invoiceId: string): Promise<Invoice> {
  const invoice = await getInvoiceById(projectId, invoiceId);

  if (invoice.status !== 'DRAFT') {
    throw new BadRequestError(`Cannot finalize invoice with status '${invoice.status}'`);
  }

  const updated = await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      status: 'OPEN',
    },
    include: {
      customer: true,
      order: {
        include: {
          product: true,
        },
      },
      subscription: {
        include: {
          product: true,
        },
      },
    },
  });

  // Send invoice email
  if (updated.customer?.email) {
    const formatCurrency = (amount: number, currency: string) => {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: currency,
      }).format(amount);
    };

    const formatDate = (date: Date | null) => {
      if (!date) return undefined;
      return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(date);
    };

    const items: string[] = [];
    if (updated.order?.product) {
      items.push(updated.order.product.name);
    }
    if (updated.subscription?.product) {
      items.push(updated.subscription.product.name);
    }

    await sendInvoiceEmail(updated.customer.email, {
      customerName: updated.customer.name || updated.customer.email,
      amount: formatCurrency(Number(updated.amount), updated.currency),
      invoiceNo: updated.invoiceNo,
      dueDate: formatDate(updated.dueDate),
      items: items.length > 0 ? items : undefined,
    });
    logger.info('Invoice email sent', { invoiceId, email: updated.customer.email });
  }

  return updated;
}

export async function payInvoice(projectId: string, invoiceId: string): Promise<Invoice> {
  const invoice = await getInvoiceById(projectId, invoiceId);

  if (invoice.status !== 'OPEN') {
    throw new BadRequestError(`Cannot pay invoice with status '${invoice.status}'`);
  }

  return prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      status: 'PAID',
      paidAt: new Date(),
    },
  });
}

export async function voidInvoice(projectId: string, invoiceId: string): Promise<Invoice> {
  const invoice = await getInvoiceById(projectId, invoiceId);

  if (!['DRAFT', 'OPEN'].includes(invoice.status)) {
    throw new BadRequestError(`Cannot void invoice with status '${invoice.status}'`);
  }

  return prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      status: 'VOID',
    },
  });
}
