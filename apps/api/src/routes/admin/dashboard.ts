import { Hono } from 'hono';
import { jwtAuth, requireRole } from '@/middleware/auth.js';
import { prisma } from '@/config/database.js';

const dashboard = new Hono();

// 应用认证中间件
dashboard.use('*', jwtAuth);

/**
 * 获取概览统计
 */
dashboard.get('/overview', async (c) => {
  const adminUser = c.get('adminUser');

  // 获取时间范围（默认最近 30 天）
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);

  // 并行查询各种统计数据
  const [
    totalRevenue,
    totalOrders,
    totalCustomers,
    pendingRefunds,
    recentOrders,
  ] = await Promise.all([
    // 总收入
    prisma.order.aggregate({
      where: {
        status: 'PAID',
        paidAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    }),

    // 总订单数
    prisma.order.count({
      where: {
        status: 'PAID',
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    }),

    // 总客户数
    prisma.customer.count(),

    // 待处理退款数
    prisma.refund.count({
      where: {
        status: 'PENDING',
      },
    }),

    // 最近订单
    prisma.order.findMany({
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        customer: true,
        project: true,
      },
    }),
  ]);

  // 获取收入趋势（按天）
  const revenueTrend = await getRevenueTrend(startDate, endDate);

  return c.json({
    success: true,
    data: {
      totalRevenue: totalRevenue._sum.amount || 0,
      totalOrders,
      totalCustomers,
      pendingRefunds,
      revenueTrend,
      recentOrders,
    },
  });
});

/**
 * 获取项目维度统计
 */
dashboard.get('/project-stats', async (c) => {
  const projects = await prisma.project.findMany({
    where: {
      status: 'ACTIVE',
    },
    include: {
      _count: {
        select: {
          orders: true,
          customers: true,
          subscriptions: true,
        },
      },
    },
  });

  // 为每个项目计算总收入
  const projectStats = await Promise.all(
    projects.map(async (project) => {
      const revenue = await prisma.order.aggregate({
        where: {
          projectId: project.id,
          status: 'PAID',
        },
        _sum: {
          amount: true,
        },
      });

      return {
        id: project.id,
        name: project.name,
        code: project.code,
        revenue: revenue._sum.amount || 0,
        orders: project._count.orders,
        customers: project._count.customers,
        subscriptions: project._count.subscriptions,
      };
    })
  );

  return c.json({
    success: true,
    data: projectStats,
  });
});

/**
 * 获取收入趋势
 */
async function getRevenueTrend(startDate: Date, endDate: Date) {
  const orders = await prisma.order.findMany({
    where: {
      status: 'PAID',
      paidAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    select: {
      paidAt: true,
      amount: true,
    },
    orderBy: {
      paidAt: 'asc',
    },
  });

  // 按天分组统计
  const trendMap = new Map<string, number>();

  orders.forEach((order) => {
    if (order.paidAt) {
      const date = order.paidAt.toISOString().split('T')[0];
      trendMap.set(date, (trendMap.get(date) || 0) + Number(order.amount));
    }
  });

  // 转换为数组格式
  return Array.from(trendMap.entries()).map(([date, amount]) => ({
    date,
    amount,
  }));
}

export default dashboard;
