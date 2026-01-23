import { Hono } from 'hono';
import { prisma } from '../../config';
import { adminAuth } from '../../middleware/admin-auth';
import { NotFoundError, BadRequestError } from '../../utils/error';
import { generateRefundNo } from '../../utils/crypto';

const refunds = new Hono();

refunds.use('/*', adminAuth);

// List all refunds
refunds.get('/', async (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const status = c.req.query('status');

  const where = status ? { status: status as any } : {};

  const [refundsList, total] = await Promise.all([
    prisma.refund.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: true,
        order: true,
        project: {
          select: { name: true },
        },
      },
    }),
    prisma.refund.count({ where }),
  ]);

  return c.json({
    success: true,
    data: refundsList.map((refund) => ({
      ...refund,
      amount: Number(refund.amount),
      order: {
        ...refund.order,
        amount: Number(refund.order.amount),
      },
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Get refund details
refunds.get('/:id', async (c) => {
  const refundId = c.req.param('id');

  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: {
      customer: true,
      order: {
        include: {
          product: true,
        },
      },
      project: true,
    },
  });

  if (!refund) {
    throw new NotFoundError('Refund', refundId);
  }

  return c.json({
    success: true,
    data: {
      ...refund,
      amount: Number(refund.amount),
      order: {
        ...refund.order,
        amount: Number(refund.order.amount),
      },
    },
  });
});

// Process refund (admin action)
refunds.post('/:id/process', async (c) => {
  const refundId = c.req.param('id');
  const adminUser = c.get('adminUser');

  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: { order: true },
  });

  if (!refund) {
    throw new NotFoundError('Refund', refundId);
  }

  if (refund.status !== 'PENDING') {
    throw new BadRequestError(`Cannot process refund with status '${refund.status}'`);
  }

  // Update refund status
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
      .filter((r) => r.status === 'SUCCEEDED' || r.id === refundId)
      .reduce((sum, r) => sum + Number(r.amount), 0);

    const newStatus =
      totalRefunded >= Number(order.amount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    await prisma.order.update({
      where: { id: order.id },
      data: { status: newStatus },
    });
  }

  // Create transaction record
  await prisma.transaction.create({
    data: {
      projectId: refund.projectId,
      customerId: refund.customerId,
      orderId: refund.orderId,
      type: 'REFUND',
      amount: -Number(refund.amount),
      currency: refund.currency,
      description: `Refund ${refund.refundNo} processed`,
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'PROCESS_REFUND',
      resource: 'refund',
      resourceId: refundId,
      details: {
        refundNo: refund.refundNo,
        amount: Number(refund.amount),
      },
    },
  });

  return c.json({
    success: true,
    data: {
      ...updatedRefund,
      amount: Number(updatedRefund.amount),
    },
  });
});

// Reject refund
refunds.post('/:id/reject', async (c) => {
  const refundId = c.req.param('id');
  const adminUser = c.get('adminUser');
  const body = await c.req.json().catch(() => ({}));

  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
  });

  if (!refund) {
    throw new NotFoundError('Refund', refundId);
  }

  if (refund.status !== 'PENDING') {
    throw new BadRequestError(`Cannot reject refund with status '${refund.status}'`);
  }

  const updatedRefund = await prisma.refund.update({
    where: { id: refundId },
    data: {
      status: 'CANCELED',
      metadata: {
        ...(refund.metadata as object || {}),
        rejectionReason: body.reason || 'Rejected by admin',
      },
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'REJECT_REFUND',
      resource: 'refund',
      resourceId: refundId,
      details: {
        refundNo: refund.refundNo,
        reason: body.reason,
      },
    },
  });

  return c.json({
    success: true,
    data: {
      ...updatedRefund,
      amount: Number(updatedRefund.amount),
    },
  });
});

// Create manual refund (admin initiated)
refunds.post('/', async (c) => {
  const adminUser = c.get('adminUser');
  const body = await c.req.json();

  const { orderId, amount, reason } = body;

  if (!orderId || !amount) {
    throw new BadRequestError('orderId and amount are required');
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { refunds: true },
  });

  if (!order) {
    throw new NotFoundError('Order', orderId);
  }

  if (!['PAID', 'PARTIALLY_REFUNDED'].includes(order.status)) {
    throw new BadRequestError(`Cannot refund order with status '${order.status}'`);
  }

  const totalRefunded = order.refunds
    .filter((r) => r.status === 'SUCCEEDED')
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const availableForRefund = Number(order.amount) - totalRefunded;

  if (amount > availableForRefund) {
    throw new BadRequestError(
      `Refund amount (${amount}) exceeds available amount (${availableForRefund})`
    );
  }

  const refund = await prisma.refund.create({
    data: {
      projectId: order.projectId,
      customerId: order.customerId,
      orderId: order.id,
      refundNo: generateRefundNo(),
      amount,
      currency: order.currency,
      reason: reason || 'Admin initiated refund',
      status: 'SUCCEEDED',
      processedAt: new Date(),
      metadata: {
        initiatedBy: adminUser.id,
      },
    },
  });

  // Update order status
  const newTotalRefunded = totalRefunded + amount;
  const newStatus =
    newTotalRefunded >= Number(order.amount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

  await prisma.order.update({
    where: { id: order.id },
    data: { status: newStatus },
  });

  // Create transaction record
  await prisma.transaction.create({
    data: {
      projectId: order.projectId,
      customerId: order.customerId,
      orderId: order.id,
      type: 'REFUND',
      amount: -amount,
      currency: order.currency,
      description: `Manual refund ${refund.refundNo}`,
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'CREATE_MANUAL_REFUND',
      resource: 'refund',
      resourceId: refund.id,
      details: {
        refundNo: refund.refundNo,
        orderId: order.id,
        amount,
        reason,
      },
    },
  });

  return c.json({
    success: true,
    data: {
      ...refund,
      amount: Number(refund.amount),
    },
  }, 201);
});

export default refunds;
