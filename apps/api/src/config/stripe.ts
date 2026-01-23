import Stripe from 'stripe';
import { env } from './env';

let stripe: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!env.STRIPE_SECRET_KEY) {
    return null;
  }

  if (!stripe) {
    stripe = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
      typescript: true,
    });
  }

  return stripe;
}

export function isStripeEnabled(): boolean {
  return !!env.STRIPE_SECRET_KEY;
}
