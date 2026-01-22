import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { apiKeyAuth } from '@/middleware/auth.js';
import { customerService } from '@/services/customer.service.js';

const customers = new Hono();

// 应用认证中间件
customers.use('*', apiKeyAuth);

/**
 * 创建客户
 */
customers.post(
  '/',
  zValidator(
    'json',
    z.object({
      email: z.string().email(),
      name: z.string().optional(),
      phone: z.string().optional(),
      metadata: z.record(z.any()).optional(),
    })
  ),
  async (c) => {
    const project = c.get('project');
    const body = c.req.valid('json');

    const customer = await customerService.createCustomer({
      projectId: project.id,
      ...body,
    });

    return c.json({
      success: true,
      data: customer,
    });
  }
);

/**
 * 获取客户列表
 */
customers.get('/', async (c) => {
  const project = c.get('project');
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const search = c.req.query('search');

  const result = await customerService.getCustomers({
    projectId: project.id,
    page,
    limit,
    search,
  });

  return c.json({
    success: true,
    ...result,
  });
});

/**
 * 获取客户详情
 */
customers.get('/:id', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const customer = await customerService.getCustomer(id);

  // 验证客户是否属于该项目
  if (customer.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Customer not found',
        },
      },
      404
    );
  }

  return c.json({
    success: true,
    data: customer,
  });
});

/**
 * 更新客户
 */
customers.put(
  '/:id',
  zValidator(
    'json',
    z.object({
      email: z.string().email().optional(),
      name: z.string().optional(),
      phone: z.string().optional(),
      metadata: z.record(z.any()).optional(),
    })
  ),
  async (c) => {
    const id = c.req.param('id');
    const project = c.get('project');
    const body = c.req.valid('json');

    const customer = await customerService.getCustomer(id);

    // 验证客户是否属于该项目
    if (customer.projectId !== project.id) {
      return c.json(
        {
          success: false,
          error: {
            message: 'Customer not found',
          },
        },
        404
      );
    }

    const updated = await customerService.updateCustomer(id, body);

    return c.json({
      success: true,
      data: updated,
    });
  }
);

/**
 * 删除客户
 */
customers.delete('/:id', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const customer = await customerService.getCustomer(id);

  // 验证客户是否属于该项目
  if (customer.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Customer not found',
        },
      },
      404
    );
  }

  await customerService.deleteCustomer(id);

  return c.json({
    success: true,
    message: 'Customer deleted successfully',
  });
});

export default customers;
