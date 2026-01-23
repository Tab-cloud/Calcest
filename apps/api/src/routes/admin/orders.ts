import { Hono } from 'hono';
import { prisma } from '../../config';
import { adminAuth } from '../../middleware/admin-auth';
import { NotFoundError } from '../../utils/error';

const orders = new Hono();

orders.use('/*', adminAuth);

// Get order details
orders.get('/:id', async (c) => {
  const orderId = c.req.param('id');

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: true,
      product: true,
      project: true,
      refunds: true,
      transactions: true,
      invoice: true,
    },
  });

  if (!order) {
    throw new NotFoundError('Order', orderId);
  }

  return c.json({
    success: true,
    data: {
      ...order,
      amount: Number(order.amount),
      refunds: order.refunds.map((r) => ({
        ...r,
        amount: Number(r.amount),
      })),
      transactions: order.transactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
      })),
    },
  });
});

// Get order timeline/history
orders.get('/:id/timeline', async (c) => {
  const orderId = c.req.param('id');

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      transactions: {
        orderBy: { createdAt: 'asc' },
      },
      refunds: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!order) {
    throw new NotFoundError('Order', orderId);
  }

  // Build timeline
  const timeline: Array<{
    type: string;
    description: string;
    amount?: number;
    status?: string;
    createdAt: Date;
  }> = [];

  // Order created
  timeline.push({
    type: 'order_created',
    description: `Order ${order.orderNo} created`,
    amount: Number(order.amount),
    createdAt: order.createdAt,
  });

  // Payment
  if (order.paidAt) {
    timeline.push({
      type: 'payment_received',
      description: 'Payment received',
      amount: Number(order.amount),
      createdAt: order.paidAt,
    });
  }

  // Refunds
  order.refunds.forEach((refund) => {
    timeline.push({
      type: 'refund',
      description: `Refund ${refund.refundNo}`,
      amount: Number(refund.amount),
      status: refund.status,
      createdAt: refund.createdAt,
    });
  });

  // Sort by date
  timeline.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return c.json({
    success: true,
    data: timeline,
  });
});

export default orders;
