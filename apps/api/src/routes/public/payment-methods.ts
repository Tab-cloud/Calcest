import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../../config';
import { apiKeyAuth } from '../../middleware/auth';
import { NotFoundError, BadRequestError } from '../../utils/error';
import * as stripeService from '../../services/stripe.service';

const paymentMethods = new Hono();

// All routes require API key auth
paymentMethods.use('/*', apiKeyAuth);

// Create a SetupIntent to save payment method
paymentMethods.post('/setup-intent', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();

  const schema = z.object({
    customerId: z.string().uuid(),
  });

  const { customerId } = schema.parse(body);

  // Verify customer exists and belongs to project
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, projectId: project.id },
  });

  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  if (!customer.stripeId) {
    throw new BadRequestError('Customer does not have a Stripe account. Create customer in Stripe first.');
  }

  const setupIntent = await stripeService.createSetupIntent(customer.stripeId, {
    projectId: project.id,
    customerId: customer.id,
  });

  if (!setupIntent) {
    throw new BadRequestError('Failed to create setup intent. Stripe may not be configured.');
  }

  return c.json({
    success: true,
    data: {
      setupIntentId: setupIntent.id,
      clientSecret: setupIntent.client_secret,
      customerId: customer.id,
    },
  });
});

// List customer's payment methods
paymentMethods.get('/customer/:customerId', async (c) => {
  const project = c.get('project');
  const customerId = c.req.param('customerId');

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, projectId: project.id },
  });

  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  if (!customer.stripeId) {
    return c.json({
      success: true,
      data: [],
    });
  }

  const methods = await stripeService.listPaymentMethods(customer.stripeId);

  if (!methods) {
    return c.json({
      success: true,
      data: [],
    });
  }

  // Get default payment method
  const stripeCustomer = await stripeService.getCustomer(customer.stripeId);
  const defaultPaymentMethodId = stripeCustomer?.invoice_settings?.default_payment_method;

  return c.json({
    success: true,
    data: methods.map(pm => ({
      id: pm.id,
      type: pm.type,
      isDefault: pm.id === defaultPaymentMethodId,
      card: pm.card ? {
        brand: pm.card.brand,
        last4: pm.card.last4,
        expMonth: pm.card.exp_month,
        expYear: pm.card.exp_year,
        funding: pm.card.funding,
      } : null,
      billingDetails: {
        name: pm.billing_details?.name,
        email: pm.billing_details?.email,
        phone: pm.billing_details?.phone,
        address: pm.billing_details?.address,
      },
      createdAt: new Date(pm.created * 1000).toISOString(),
    })),
  });
});

// Attach payment method to customer
paymentMethods.post('/attach', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();

  const schema = z.object({
    customerId: z.string().uuid(),
    paymentMethodId: z.string(),
    setAsDefault: z.boolean().optional().default(false),
  });

  const { customerId, paymentMethodId, setAsDefault } = schema.parse(body);

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, projectId: project.id },
  });

  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  if (!customer.stripeId) {
    throw new BadRequestError('Customer does not have a Stripe account');
  }

  const attached = await stripeService.attachPaymentMethod(paymentMethodId, customer.stripeId);

  if (!attached) {
    throw new BadRequestError('Failed to attach payment method');
  }

  // Set as default if requested
  if (setAsDefault) {
    await stripeService.setDefaultPaymentMethod(customer.stripeId, paymentMethodId);
  }

  return c.json({
    success: true,
    data: {
      id: attached.id,
      type: attached.type,
      card: attached.card ? {
        brand: attached.card.brand,
        last4: attached.card.last4,
        expMonth: attached.card.exp_month,
        expYear: attached.card.exp_year,
      } : null,
    },
  });
});

// Detach payment method from customer
paymentMethods.delete('/:paymentMethodId', async (c) => {
  const project = c.get('project');
  const paymentMethodId = c.req.param('paymentMethodId');
  const customerId = c.req.query('customerId');

  if (!customerId) {
    throw new BadRequestError('customerId query parameter is required');
  }

  // Verify customer belongs to project
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, projectId: project.id },
  });

  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  // Verify payment method belongs to customer
  const paymentMethod = await stripeService.getPaymentMethod(paymentMethodId);
  if (!paymentMethod || paymentMethod.customer !== customer.stripeId) {
    throw new NotFoundError('Payment method not found');
  }

  const detached = await stripeService.detachPaymentMethod(paymentMethodId);

  if (!detached) {
    throw new BadRequestError('Failed to detach payment method');
  }

  return c.json({
    success: true,
    message: 'Payment method removed successfully',
  });
});

// Set default payment method
paymentMethods.post('/set-default', async (c) => {
  const project = c.get('project');
  const body = await c.req.json();

  const schema = z.object({
    customerId: z.string().uuid(),
    paymentMethodId: z.string(),
  });

  const { customerId, paymentMethodId } = schema.parse(body);

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, projectId: project.id },
  });

  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  if (!customer.stripeId) {
    throw new BadRequestError('Customer does not have a Stripe account');
  }

  const updated = await stripeService.setDefaultPaymentMethod(customer.stripeId, paymentMethodId);

  if (!updated) {
    throw new BadRequestError('Failed to set default payment method');
  }

  return c.json({
    success: true,
    message: 'Default payment method updated',
  });
});

export default paymentMethods;
