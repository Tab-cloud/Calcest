import { Hono } from 'hono';
import { z } from 'zod';
import { apiKeyAuth } from '../../middleware/auth';
import * as paymentService from '../../services/payment.service';
import { paginationSchema } from '../../utils/pagination';

const payments = new Hono();

payments.use('/*', apiKeyAuth);

const createPaymentSchema = z.object({
  customerId: z.string().uuid(),
  productId: z.string().uuid().optional(),
  amount: z.number().positive(),
  currency: z.string().length(3).optional(),
  paymentMethod: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const createCheckoutSchema = z.object({
  customerId: z.string().uuid(),
  productId: z.string().uuid().optional(),
  amount: z.number().positive(),
  currency: z.string().length(3).optional(),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
  metadata: z.record(z.unknown()).optional(),
});

// Create payment (PaymentIntent - requires client-side integration)
payments.post('/', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();
  const input = createPaymentSchema.parse(body);

  const payment = await paymentService.createPayment({
    projectId: project.id,
    ...input,
  });

  return c.json({
    success: true,
    data: payment,
  }, 201);
});

// Create checkout session (Stripe hosted payment page)
payments.post('/checkout', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();
  const input = createCheckoutSchema.parse(body);

  // Use project's webhookUrl and append projectUrl as query parameter
  const successUrl = project.webhookUrl || input.successUrl;
  const cancelUrl = project.webhookUrl || input.cancelUrl;

  const checkout = await paymentService.createCheckoutSession({
    projectId: project.id,
    successUrl,
    cancelUrl,
    ...input,
  });

  return c.json({
    success: true,
    data: checkout,
  }, 201);
});

// List payments
payments.get('/', async (c) => {
  const project = c.get('project');
  const query = c.req.query();
  const params = paginationSchema.parse(query);

  const filters = {
    status: query.status as any,
    customerId: query.customerId,
    productId: query.productId,
    startDate: query.startDate ? new Date(query.startDate) : undefined,
    endDate: query.endDate ? new Date(query.endDate) : undefined,
  };

  const result = await paymentService.listPayments(project.id, params, filters);

  return c.json({
    success: true,
    ...result,
  });
});

// Get payment by ID
payments.get('/:id', async (c) => {
  const project = c.get('project');
  const paymentId = c.req.param('id');

  const payment = await paymentService.getPaymentById(project.id, paymentId);

  return c.json({
    success: true,
    data: payment,
  });
});

// Confirm payment
payments.post('/:id/confirm', async (c) => {
  const project = c.get('project');
  const paymentId = c.req.param('id');

  const payment = await paymentService.confirmPayment(project.id, paymentId);

  return c.json({
    success: true,
    data: payment,
  });
});

// Cancel payment
payments.post('/:id/cancel', async (c) => {
  const project = c.get('project');
  const paymentId = c.req.param('id');

  const payment = await paymentService.cancelPayment(project.id, paymentId);

  return c.json({
    success: true,
    data: payment,
  });
});

export default payments;
