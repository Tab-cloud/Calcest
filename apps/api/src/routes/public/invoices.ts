import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { apiKeyAuth } from '@/middleware/auth.js';
import { invoiceService } from '@/services/invoice.service.js';

const invoices = new Hono();

// 应用认证中间件
invoices.use('*', apiKeyAuth);

/**
 * 创建发票
 */
invoices.post(
  '/',
  zValidator(
    'json',
    z.object({
      customer_id: z.string().uuid(),
      order_id: z.string().uuid().optional(),
      due_date: z.string().optional(),
      items: z.array(
        z.object({
          description: z.string(),
          quantity: z.number().positive(),
          unit_price: z.number().positive(),
        })
      ),
      notes: z.string().optional(),
      metadata: z.record(z.any()).optional(),
    })
  ),
  async (c) => {
    const project = c.get('project');
    const body = c.req.valid('json');

    const invoice = await invoiceService.createInvoice({
      projectId: project.id,
      customerId: body.customer_id,
      orderId: body.order_id,
      dueDate: body.due_date ? new Date(body.due_date) : undefined,
      items: body.items,
      notes: body.notes,
      metadata: body.metadata,
    });

    return c.json({
      success: true,
      data: invoice,
    });
  }
);

/**
 * 获取发票列表
 */
invoices.get('/', async (c) => {
  const project = c.get('project');
  const customerId = c.req.query('customer_id');
  const status = c.req.query('status');
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');

  const result = await invoiceService.getInvoices({
    projectId: project.id,
    customerId,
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
 * 获取发票详情
 */
invoices.get('/:id', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const invoice = await invoiceService.getInvoice(id);

  // 验证发票是否属于该项目
  if (invoice.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Invoice not found',
        },
      },
      404
    );
  }

  return c.json({
    success: true,
    data: invoice,
  });
});

/**
 * 发送发票
 */
invoices.post('/:id/send', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const invoice = await invoiceService.getInvoice(id);

  // 验证发票是否属于该项目
  if (invoice.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Invoice not found',
        },
      },
      404
    );
  }

  const updated = await invoiceService.sendInvoice(id);

  return c.json({
    success: true,
    data: updated,
  });
});

/**
 * 标记为已支付
 */
invoices.post('/:id/pay', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const invoice = await invoiceService.getInvoice(id);

  // 验证发票是否属于该项目
  if (invoice.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Invoice not found',
        },
      },
      404
    );
  }

  const updated = await invoiceService.markAsPaid(id);

  return c.json({
    success: true,
    data: updated,
  });
});

/**
 * 作废发票
 */
invoices.post('/:id/void', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const invoice = await invoiceService.getInvoice(id);

  // 验证发票是否属于该项目
  if (invoice.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Invoice not found',
        },
      },
      404
    );
  }

  const updated = await invoiceService.voidInvoice(id);

  return c.json({
    success: true,
    data: updated,
  });
});

/**
 * 生成 PDF
 */
invoices.post('/:id/pdf', async (c) => {
  const id = c.req.param('id');
  const project = c.get('project');

  const invoice = await invoiceService.getInvoice(id);

  // 验证发票是否属于该项目
  if (invoice.projectId !== project.id) {
    return c.json(
      {
        success: false,
        error: {
          message: 'Invoice not found',
        },
      },
      404
    );
  }

  const result = await invoiceService.generatePdf(id);

  return c.json({
    success: true,
    data: result,
  });
});

export default invoices;
