import { Hono } from 'hono';
import { z } from 'zod';
import { apiKeyAuth } from '../../middleware/auth';
import * as customerService from '../../services/customer.service';
import { paginationSchema } from '../../utils/pagination';

const customers = new Hono();

// Apply API key auth to all routes
customers.use('/*', apiKeyAuth);

const createCustomerSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  phone: z.string().optional(),
  externalId: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

// Create customer
customers.post('/', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();
  const input = createCustomerSchema.parse(body);

  const customer = await customerService.createCustomer({
    projectId: project.id,
    ...input,
  });

  return c.json({
    success: true,
    data: customer,
  }, 201);
});

// List customers
customers.get('/', async (c) => {
  const project = c.get('project');
  const query = c.req.query();
  const params = paginationSchema.parse(query);

  const result = await customerService.listCustomers(project.id, params);

  return c.json({
    success: true,
    ...result,
  });
});

// Get customer by ID
customers.get('/:id', async (c) => {
  const project = c.get('project');
  const customerId = c.req.param('id');

  const customer = await customerService.getCustomerById(project.id, customerId);

  return c.json({
    success: true,
    data: customer,
  });
});

// Update customer
customers.patch('/:id', async (c) => {
  const project = c.get('project');
  const customerId = c.req.param('id');
  const body = await c.req.json();

  const updateSchema = z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    metadata: z.record(z.unknown()).optional(),
  });

  const input = updateSchema.parse(body);
  const customer = await customerService.updateCustomer(project.id, customerId, input);

  return c.json({
    success: true,
    data: customer,
  });
});

// Delete customer
customers.delete('/:id', async (c) => {
  const project = c.get('project');
  const customerId = c.req.param('id');

  await customerService.deleteCustomer(project.id, customerId);

  return c.json({
    success: true,
    message: 'Customer deleted',
  });
});

export default customers;
