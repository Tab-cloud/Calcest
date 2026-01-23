import { Hono } from 'hono';
import { env, prisma } from '../../config';
import * as stripeService from '../../services/stripe.service';
import { logger } from '../../utils/logger';
import { BadRequestError } from '../../utils/error';

const webhooks = new Hono();

// Stripe webhook
webhooks.post('/stripe', async (c) => {
  if (!stripeService.isStripeEnabled()) {
    throw new BadRequestError('Stripe is not configured');
  }

  const signature = c.req.header('stripe-signature');
  if (!signature) {
    throw new BadRequestError('Missing Stripe signature');
  }

  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new BadRequestError('Stripe webhook secret not configured');
  }

  const rawBody = await c.req.text();

  let event;
  try {
    event = await stripeService.constructWebhookEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    logger.error('Stripe webhook signature verification failed', err);
    throw new BadRequestError('Invalid Stripe signature');
  }

  logger.info('Stripe webhook received', { type: event.type, id: event.id });

  // Handle different event types
  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentIntentSucceeded(event.data.object);
      break;

    case 'payment_intent.payment_failed':
      await handlePaymentIntentFailed(event.data.object);
      break;

    case 'invoice.paid':
      await handleInvoicePaid(event.data.object);
      break;

    case 'invoice.payment_failed':
      await handleInvoicePaymentFailed(event.data.object);
      break;

    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object);
      break;

    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object);
      break;

    default:
      logger.info('Unhandled Stripe event type', { type: event.type });
  }

  return c.json({ received: true });
});

async function handlePaymentIntentSucceeded(paymentIntent: any) {
  const order = await prisma.order.findFirst({
    where: { stripePaymentIntentId: paymentIntent.id },
  });

  if (order) {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });
    logger.info('Order marked as paid', { orderId: order.id });
  }
}

async function handlePaymentIntentFailed(paymentIntent: any) {
  const order = await prisma.order.findFirst({
    where: { stripePaymentIntentId: paymentIntent.id },
  });

  if (order) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'FAILED' },
    });
    logger.info('Order marked as failed', { orderId: order.id });
  }
}

async function handleInvoicePaid(invoice: any) {
  const dbInvoice = await prisma.invoice.findFirst({
    where: { stripeInvoiceId: invoice.id },
  });

  if (dbInvoice) {
    await prisma.invoice.update({
      where: { id: dbInvoice.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });
    logger.info('Invoice marked as paid', { invoiceId: dbInvoice.id });
  }
}

async function handleInvoicePaymentFailed(invoice: any) {
  const dbInvoice = await prisma.invoice.findFirst({
    where: { stripeInvoiceId: invoice.id },
  });

  if (dbInvoice) {
    await prisma.invoice.update({
      where: { id: dbInvoice.id },
      data: { status: 'UNCOLLECTIBLE' },
    });
    logger.info('Invoice marked as uncollectible', { invoiceId: dbInvoice.id });
  }
}

async function handleSubscriptionUpdated(subscription: any) {
  const dbSubscription = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (dbSubscription) {
    await prisma.subscription.update({
      where: { id: dbSubscription.id },
      data: {
        status: mapStripeSubscriptionStatus(subscription.status),
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
    });
    logger.info('Subscription updated', { subscriptionId: dbSubscription.id });
  }
}

async function handleSubscriptionDeleted(subscription: any) {
  const dbSubscription = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (dbSubscription) {
    await prisma.subscription.update({
      where: { id: dbSubscription.id },
      data: {
        status: 'CANCELED',
        canceledAt: new Date(),
      },
    });
    logger.info('Subscription canceled', { subscriptionId: dbSubscription.id });
  }
}

function mapStripeSubscriptionStatus(status: string) {
  const statusMap: Record<string, any> = {
    active: 'ACTIVE',
    past_due: 'PAST_DUE',
    canceled: 'CANCELED',
    unpaid: 'UNPAID',
    paused: 'PAUSED',
  };
  return statusMap[status] || 'ACTIVE';
}

export default webhooks;
