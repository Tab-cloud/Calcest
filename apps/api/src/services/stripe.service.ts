import { getStripe, isStripeEnabled } from '../config';
import { BadRequestError } from '../utils/error';
import type Stripe from 'stripe';

export async function createCustomer(email: string, name?: string, metadata?: Record<string, string>): Promise<Stripe.Customer | null> {
  const stripe = await getStripe();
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
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert to cents
    currency: currency.toLowerCase(),
    customer: customerId,
    metadata,
  });
}

export async function confirmPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.paymentIntents.confirm(paymentIntentId);
}

export async function createRefund(
  paymentIntentId: string,
  amount?: number,
  reason?: Stripe.RefundCreateParams.Reason
): Promise<Stripe.Refund | null> {
  const stripe = await getStripe();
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
  const stripe = await getStripe();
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
  const stripe = await getStripe();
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
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    metadata,
  });
}

export async function cancelSubscription(subscriptionId: string, cancelAtPeriodEnd: boolean = true): Promise<Stripe.Subscription | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  if (cancelAtPeriodEnd) {
    return stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }

  return stripe.subscriptions.cancel(subscriptionId);
}

// ============================================
// Payment Method Management
// ============================================

// Create a SetupIntent for saving payment methods without charging
export async function createSetupIntent(
  customerId: string,
  metadata?: Record<string, string>
): Promise<Stripe.SetupIntent | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.setupIntents.create({
    customer: customerId,
    payment_method_types: ['card'],
    metadata,
  });
}

// List customer's payment methods
export async function listPaymentMethods(
  customerId: string,
  type: Stripe.PaymentMethodListParams.Type = 'card'
): Promise<Stripe.PaymentMethod[] | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  const paymentMethods = await stripe.paymentMethods.list({
    customer: customerId,
    type,
  });

  return paymentMethods.data;
}

// Get a specific payment method
export async function getPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.paymentMethods.retrieve(paymentMethodId);
}

// Attach a payment method to a customer
export async function attachPaymentMethod(
  paymentMethodId: string,
  customerId: string
): Promise<Stripe.PaymentMethod | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.paymentMethods.attach(paymentMethodId, {
    customer: customerId,
  });
}

// Detach a payment method from a customer
export async function detachPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.paymentMethods.detach(paymentMethodId);
}

// Set default payment method for a customer
export async function setDefaultPaymentMethod(
  customerId: string,
  paymentMethodId: string
): Promise<Stripe.Customer | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.customers.update(customerId, {
    invoice_settings: {
      default_payment_method: paymentMethodId,
    },
  });
}

// Get customer details including default payment method
export async function getCustomer(customerId: string): Promise<Stripe.Customer | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  const customer = await stripe.customers.retrieve(customerId);
  if (customer.deleted) return null;
  return customer as Stripe.Customer;
}

// Get payment intent details
export async function getPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.paymentIntents.retrieve(paymentIntentId);
}

// Create invoice
export async function createInvoice(
  customerId: string,
  items: { amount: number; description: string }[],
  metadata?: Record<string, string>
): Promise<Stripe.Invoice | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  // Create invoice items first
  for (const item of items) {
    await stripe.invoiceItems.create({
      customer: customerId,
      amount: Math.round(item.amount * 100),
      currency: 'cny',
      description: item.description,
    });
  }

  // Create and finalize invoice
  const invoice = await stripe.invoices.create({
    customer: customerId,
    auto_advance: true,
    metadata,
  });

  return stripe.invoices.finalizeInvoice(invoice.id);
}

// Get invoice PDF URL
export async function getInvoicePdf(invoiceId: string): Promise<string | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  const invoice = await stripe.invoices.retrieve(invoiceId);
  return invoice.invoice_pdf;
}

export async function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  webhookSecret: string
): Promise<Stripe.Event> {
  const stripe = await getStripe();
  if (!stripe) {
    throw new BadRequestError('Stripe is not configured');
  }

  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

// Create Checkout Session for one-time payment
export async function createCheckoutSession(
  successUrl: string,
  cancelUrl: string,
  amount: number,
  currency: string,
  customerId?: string,
  metadata?: Record<string, string>
): Promise<Stripe.Checkout.Session | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: metadata?.description || 'Payment',
          },
          unit_amount: Math.round(amount * 100), // Convert to cents
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer: customerId,
    metadata,
  });
}

// Create Checkout Session for subscription
export async function createSubscriptionCheckoutSession(
  successUrl: string,
  cancelUrl: string,
  priceId: string,
  customerId?: string,
  metadata?: Record<string, string>
): Promise<Stripe.Checkout.Session | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    mode: 'subscription',
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer: customerId,
    metadata,
  });
}

// Get Checkout Session details
export async function getCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session | null> {
  const stripe = await getStripe();
  if (!stripe) return null;

  return stripe.checkout.sessions.retrieve(sessionId);
}

export { isStripeEnabled };
