import { Hono } from 'hono';
import { z } from 'zod';
import { apiKeyAuth } from '../../middleware/auth';
import * as refundService from '../../services/refund.service';
import { paginationSchema } from '../../utils/pagination';

const refunds = new Hono();

refunds.use('/*', apiKeyAuth);

const createRefundSchema = z.object({
  orderId: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

// Create refund
refunds.post('/', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();
  const input = createRefundSchema.parse(body);

  const refund = await refundService.createRefund({
    projectId: project.id,
    ...input,
  });

  return c.json({
    success: true,
    data: refund,
  }, 201);
});

// List refunds
refunds.get('/', async (c) => {
  const project = c.get('project');
  const query = c.req.query();
  const params = paginationSchema.parse(query);

  const filters = {
    status: query.status as any,
    customerId: query.customerId,
    orderId: query.orderId,
    startDate: query.startDate ? new Date(query.startDate) : undefined,
    endDate: query.endDate ? new Date(query.endDate) : undefined,
  };

  const result = await refundService.listRefunds(project.id, params, filters);

  return c.json({
    success: true,
    ...result,
  });
});

// Get refund by ID
refunds.get('/:id', async (c) => {
  const project = c.get('project');
  const refundId = c.req.param('id');

  const refund = await refundService.getRefundById(project.id, refundId);

  return c.json({
    success: true,
    data: refund,
  });
});

export default refunds;
