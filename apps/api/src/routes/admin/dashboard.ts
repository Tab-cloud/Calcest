import { Hono } from 'hono';
import { prisma } from '../../config';
import { adminAuth } from '../../middleware/admin-auth';

const dashboard = new Hono();

dashboard.use('/*', adminAuth);

// Dashboard overview
dashboard.get('/overview', async (c) => {
  const now = new Date();
  const startOfDay = new Date(now.setHours(0, 0, 0, 0));
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  // Get various counts and totals
  const [
    totalCustomers,
    totalOrders,
    todayOrders,
    monthlyRevenue,
    yearlyRevenue,
    activeSubscriptions,
    pendingRefunds,
    recentOrders,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.order.count(),
    prisma.order.count({
      where: { createdAt: { gte: startOfDay } },
    }),
    prisma.order.aggregate({
      where: {
        status: 'PAID',
        paidAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
    prisma.order.aggregate({
      where: {
        status: 'PAID',
        paidAt: { gte: startOfYear },
      },
      _sum: { amount: true },
    }),
    prisma.subscription.count({
      where: { status: 'ACTIVE' },
    }),
    prisma.refund.count({
      where: { status: 'PENDING' },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: true,
        project: true,
      },
    }),
  ]);

  return c.json({
    success: true,
    data: {
      stats: {
        totalCustomers,
        totalOrders,
        todayOrders,
        monthlyRevenue: Number(monthlyRevenue._sum.amount || 0),
        yearlyRevenue: Number(yearlyRevenue._sum.amount || 0),
        activeSubscriptions,
        pendingRefunds,
      },
      recentOrders: recentOrders.map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        amount: Number(order.amount),
        currency: order.currency,
        status: order.status,
        customerEmail: order.customer.email,
        projectName: order.project.name,
        createdAt: order.createdAt,
      })),
    },
  });
});

// Revenue chart data
dashboard.get('/revenue-chart', async (c) => {
  const period = c.req.query('period') || 'month';
  const now = new Date();

  let startDate: Date;
  let groupBy: 'day' | 'month';

  switch (period) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      groupBy = 'day';
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      groupBy = 'day';
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      groupBy = 'month';
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      groupBy = 'day';
  }

  const orders = await prisma.order.findMany({
    where: {
      status: 'PAID',
      paidAt: { gte: startDate },
    },
    select: {
      amount: true,
      paidAt: true,
    },
    orderBy: { paidAt: 'asc' },
  });

  // Group by date
  const revenueByDate = new Map<string, number>();

  orders.forEach((order) => {
    if (!order.paidAt) return;

    let dateKey: string;
    if (groupBy === 'day') {
      dateKey = order.paidAt.toISOString().split('T')[0];
    } else {
      dateKey = `${order.paidAt.getFullYear()}-${String(order.paidAt.getMonth() + 1).padStart(2, '0')}`;
    }

    const current = revenueByDate.get(dateKey) || 0;
    revenueByDate.set(dateKey, current + Number(order.amount));
  });

  const chartData = Array.from(revenueByDate.entries()).map(([date, revenue]) => ({
    date,
    revenue,
  }));

  return c.json({
    success: true,
    data: chartData,
  });
});

// List all projects
dashboard.get('/projects', async (c) => {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      apiKey: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          customers: true,
          orders: true,
        },
      },
    },
  });

  return c.json({
    success: true,
    data: projects.map((p) => ({
      id: p.id,
      name: p.name,
      apiKey: p.apiKey,
      isActive: p.isActive,
      createdAt: p.createdAt,
      customerCount: p._count.customers,
      orderCount: p._count.orders,
    })),
  });
});

// List all customers (cross-project)
dashboard.get('/customers', async (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        project: {
          select: { name: true },
        },
      },
    }),
    prisma.customer.count(),
  ]);

  return c.json({
    success: true,
    data: customers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// List all orders (cross-project)
dashboard.get('/orders', async (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const status = c.req.query('status');

  const where = status ? { status: status as any } : {};

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: true,
        project: {
          select: { name: true },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return c.json({
    success: true,
    data: orders.map((order) => ({
      ...order,
      amount: Number(order.amount),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export default dashboard;
