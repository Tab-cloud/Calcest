import { Hono } from 'hono';
import { z } from 'zod';
import { apiKeyAuth } from '../../middleware/auth';
import * as invoiceService from '../../services/invoice.service';
import { generateInvoiceHtml, getInvoiceData } from '../../services/invoice-pdf.service';
import { paginationSchema } from '../../utils/pagination';

const invoices = new Hono();

invoices.use('/*', apiKeyAuth);

const createInvoiceSchema = z.object({
  customerId: z.string().uuid(),
  orderId: z.string().uuid().optional(),
  subscriptionId: z.string().uuid().optional(),
  amount: z.number().positive(),
  currency: z.string().length(3).optional(),
  dueDate: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
});

// Create invoice
invoices.post('/', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();
  const input = createInvoiceSchema.parse(body);

  const invoice = await invoiceService.createInvoice({
    projectId: project.id,
    customerId: input.customerId,
    orderId: input.orderId,
    subscriptionId: input.subscriptionId,
    amount: input.amount,
    currency: input.currency,
    dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
    metadata: input.metadata,
  });

  return c.json({
    success: true,
    data: invoice,
  }, 201);
});

// List invoices
invoices.get('/', async (c) => {
  const project = c.get('project');
  const query = c.req.query();
  const params = paginationSchema.parse(query);

  const filters = {
    status: query.status as any,
    customerId: query.customerId,
    subscriptionId: query.subscriptionId,
    startDate: query.startDate ? new Date(query.startDate) : undefined,
    endDate: query.endDate ? new Date(query.endDate) : undefined,
  };

  const result = await invoiceService.listInvoices(project.id, params, filters);

  return c.json({
    success: true,
    ...result,
  });
});

// Get invoice by ID
invoices.get('/:id', async (c) => {
  const project = c.get('project');
  const invoiceId = c.req.param('id');

  const invoice = await invoiceService.getInvoiceById(project.id, invoiceId);

  return c.json({
    success: true,
    data: invoice,
  });
});

// Finalize invoice
invoices.post('/:id/finalize', async (c) => {
  const project = c.get('project');
  const invoiceId = c.req.param('id');

  const invoice = await invoiceService.finalizeInvoice(project.id, invoiceId);

  return c.json({
    success: true,
    data: invoice,
  });
});

// Pay invoice
invoices.post('/:id/pay', async (c) => {
  const project = c.get('project');
  const invoiceId = c.req.param('id');

  const invoice = await invoiceService.payInvoice(project.id, invoiceId);

  return c.json({
    success: true,
    data: invoice,
  });
});

// Void invoice
invoices.post('/:id/void', async (c) => {
  const project = c.get('project');
  const invoiceId = c.req.param('id');

  const invoice = await invoiceService.voidInvoice(project.id, invoiceId);

  return c.json({
    success: true,
    data: invoice,
  });
});

// Get invoice HTML (for PDF conversion)
invoices.get('/:id/html', async (c) => {
  const project = c.get('project');
  const invoiceId = c.req.param('id');

  const html = await generateInvoiceHtml(invoiceId, project.id);

  c.header('Content-Type', 'text/html; charset=utf-8');
  return c.html(html);
});

// Get invoice data (structured JSON for custom rendering)
invoices.get('/:id/export', async (c) => {
  const project = c.get('project');
  const invoiceId = c.req.param('id');

  const data = await getInvoiceData(invoiceId, project.id);

  return c.json({
    success: true,
    data,
  });
});

export default invoices;
