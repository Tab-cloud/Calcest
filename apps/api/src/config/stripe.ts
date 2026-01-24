import Stripe from 'stripe';
import { env } from './env';
import { prisma } from './database';
import { decrypt } from '../utils/crypto';

let stripe: Stripe | null = null;
let cachedSecretKey: string | null = null;

async function getStripeSecretKey(): Promise<string | null> {
  // First, try to get from database (dynamic configuration)
  try {
    const secretKeySetting = await prisma.systemSetting.findUnique({
      where: { key: 'stripe_secret_key' },
    });

    if (secretKeySetting?.value) {
      return decrypt(secretKeySetting.value);
    }
  } catch (error) {
    // If database query fails, fall back to env variable
    console.error('Failed to read Stripe key from database:', error);
  }

  // Fall back to environment variable
  return env.STRIPE_SECRET_KEY || null;
}

export async function getStripe(): Promise<Stripe | null> {
  const secretKey = await getStripeSecretKey();

  if (!secretKey) {
    return null;
  }

  // Re-initialize Stripe if secret key changed
  if (cachedSecretKey !== secretKey) {
    stripe = new Stripe(secretKey, {
      apiVersion: '2023-10-16',
      typescript: true,
    });
    cachedSecretKey = secretKey;
  }

  return stripe;
}

async function getStripeWebhookSecret(): Promise<string | null> {
  // First, try to get from database (dynamic configuration)
  try {
    const webhookSecretSetting = await prisma.systemSetting.findUnique({
      where: { key: 'stripe_webhook_secret' },
    });

    if (webhookSecretSetting?.value) {
      return decrypt(webhookSecretSetting.value);
    }
  } catch (error) {
    // If database query fails, fall back to env variable
    console.error('Failed to read Stripe webhook secret from database:', error);
  }

  // Fall back to environment variable
  return env.STRIPE_WEBHOOK_SECRET || null;
}

export { getStripeWebhookSecret };

export function isStripeEnabled(): boolean {
  return !!env.STRIPE_SECRET_KEY;
}

// Synchronous version for backwards compatibility
// Note: This only uses env variables, not database
export function getStripeSync(): Stripe | null {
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
