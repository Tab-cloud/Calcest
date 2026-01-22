import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { jwtAuth, requireRole } from '@/middleware/auth.js';
import { refundService } from '@/services/refund.service.js';

const refunds = new Hono();

// 应用认证和权限中间件
refunds.use('*', jwtAuth);
refunds.use('*', requireRole('ADMIN', 'ACCOUNTANT'));

/**
 * 获取待处理的退款列表
 */
refunds.get('/pending', async (c) => {
  const adminUser = c.get('adminUser');

  const result = await refundService.getRefunds({
    projectId: '', // 管理员可以查看所有项目的退款
    status: 'PENDING',
    page: 1,
    limit: 100,
  });

  return c.json({
    success: true,
    data: result.data,
  });
});

/**
 * 获取所有退款列表
 */
refunds.get('/', async (c) => {
  const status = c.req.query('status');
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const projectId = c.req.query('project_id');

  // TODO: 如果指定了项目 ID，验证管理员是否有权限

  const result = await refundService.getRefunds({
    projectId: projectId || '',
    status,
    page,
    limit,
  });

  return c.json({
    success: true,
    ...result,
  });
});

/**
 * 获取退款详情
 */
refunds.get('/:id', async (c) => {
  const id = c.req.param('id');

  const refund = await refundService.getRefund(id);

  return c.json({
    success: true,
    data: refund,
  });
});

/**
 * 批准退款
 */
refunds.post(
  '/:id/approve',
  zValidator(
    'json',
    z.object({
      notes: z.string().optional(),
    })
  ),
  async (c) => {
    const id = c.req.param('id');
    const adminUser = c.get('adminUser');
    const body = c.req.valid('json');

    const refund = await refundService.approveRefund(
      id,
      adminUser.email,
      body.notes
    );

    return c.json({
      success: true,
      data: refund,
    });
  }
);

/**
 * 拒绝退款
 */
refunds.post(
  '/:id/reject',
  zValidator(
    'json',
    z.object({
      reason: z.string().min(1),
    })
  ),
  async (c) => {
    const id = c.req.param('id');
    const body = c.req.valid('json');

    const refund = await refundService.rejectRefund(id, body.reason);

    return c.json({
      success: true,
      data: refund,
    });
  }
);

export default refunds;
