import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { apiKeyAuth } from '@/middleware/auth.js';
import { refundService } from '@/services/refund.service.js';

const refunds = new Hono();

// 应用认证中间件
refunds.use('*', apiKeyAuth);

/**
 * 创建退款申请
 */
refunds.post(
  '/',
  zValidator(
    'json',
    z.object({
      order_id: z.string().uuid(),
      amount: z.number().positive().optional(),
      reason: z.string().optional(),
      metadata: z.record(z.any()).optional(),
    })
  ),
  async (c) => {
    const project = c.get('project');
    const body = c.req.valid('json');

    const refund = await refundService.createRefund({
      projectId: project.id,
      orderId: body.order_id,
      amount: body.amount,
      reason: body.reason,
      metadata: body.metadata,
    });

    return c.json({
      success: true,
      data: refund,
    });
  }
);

/**
 * 获取退款列表
 */
refunds.get('/', async (c) => {
  const project = c.get('project');
  const status = c.req.query('status');
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');

  const result = await refundService.getRefunds({
    projectId: project.id,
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
  const project = c.get('project');

  const refund = await refundService.getRefund(id);

  // 验证退款是否属于该项目
  if (refund.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Refund not found',
        },
      },
      404
    );
  }

  return c.json({
    success: true,
    data: refund,
  });
});

export default refunds;
