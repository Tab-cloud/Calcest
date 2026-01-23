import { getStripe, isStripeEnabled } from '../config';
import { BadRequestError } from '../utils/error';
import type Stripe from 'stripe';

export async function createCustomer(email: string, name?: string, metadata?: Record<string, string>): Promise<Stripe.Customer | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.customers.create({
    email,
    name,
    metadata,
  });
}

export async function createPaymentIntent(
  amount: number,
  currency: string,
  customerId?: string,
  metadata?: Record<string, string>
): Promise<Stripe.PaymentIntent | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert to cents
    currency: currency.toLowerCase(),
    customer: customerId,
    metadata,
  });
}

export async function confirmPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.paymentIntents.confirm(paymentIntentId);
}

export async function createRefund(
  paymentIntentId: string,
  amount?: number,
  reason?: Stripe.RefundCreateParams.Reason
): Promise<Stripe.Refund | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amount ? Math.round(amount * 100) : undefined,
    reason,
  });
}

export async function createProduct(
  name: string,
  description?: string,
  metadata?: Record<string, string>
): Promise<Stripe.Product | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.products.create({
    name,
    description,
    metadata,
  });
}

export async function createPrice(
  productId: string,
  amount: number,
  currency: string,
  recurring?: { interval: 'day' | 'week' | 'month' | 'year' }
): Promise<Stripe.Price | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.prices.create({
    product: productId,
    unit_amount: Math.round(amount * 100),
    currency: currency.toLowerCase(),
    recurring,
  });
}

export async function createSubscription(
  customerId: string,
  priceId: string,
  metadata?: Record<string, string>
): Promise<Stripe.Subscription | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  return stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    metadata,
  });
}

export async function cancelSubscription(subscriptionId: string, cancelAtPeriodEnd: boolean = true): Promise<Stripe.Subscription | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  if (cancelAtPeriodEnd) {
    return stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }

  return stripe.subscriptions.cancel(subscriptionId);
}

export async function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  webhookSecret: string
): Promise<Stripe.Event> {
  const stripe = getStripe();
  if (!stripe) {
    throw new BadRequestError('Stripe is not configured');
  }

  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

export { isStripeEnabled };
