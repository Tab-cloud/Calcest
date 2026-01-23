import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../../config';
import { adminAuth } from '../../middleware/admin-auth';
import { encrypt, decrypt } from '../../utils/crypto';
import { ForbiddenError } from '../../utils/error';
import Stripe from 'stripe';

const settings = new Hono();

// All routes require admin auth
settings.use('*', adminAuth);

// Stripe settings schema
const stripeSettingsSchema = z.object({
  secretKey: z.string().min(1, 'Secret Key is required'),
  publishableKey: z.string().min(1, 'Publishable Key is required'),
  webhookSecret: z.string().optional(),
});

// Get Stripe settings
settings.get('/stripe', async (c) => {
  const adminUser = c.get('adminUser');

  // Only SUPER_ADMIN can view settings
  if (adminUser.role !== 'SUPER_ADMIN') {
    throw new ForbiddenError('Only super admin can view settings');
  }

  const secretKey = await prisma.systemSetting.findUnique({
    where: { key: 'stripe_secret_key' },
  });

  const publishableKey = await prisma.systemSetting.findUnique({
    where: { key: 'stripe_publishable_key' },
  });

  const webhookSecret = await prisma.systemSetting.findUnique({
    where: { key: 'stripe_webhook_secret' },
  });

  // Mask the secret key for display
  const maskedSecretKey = secretKey?.value
    ? decrypt(secretKey.value).replace(/^(.{7}).*(.{4})$/, '$1****$2')
    : '';

  const maskedWebhookSecret = webhookSecret?.value
    ? decrypt(webhookSecret.value).replace(/^(.{7}).*(.{4})$/, '$1****$2')
    : '';

  return c.json({
    success: true,
    data: {
      secretKey: maskedSecretKey,
      publishableKey: publishableKey?.value || '',
      webhookSecret: maskedWebhookSecret,
      isConfigured: !!secretKey?.value && !!publishableKey?.value,
    },
  });
});

// Update Stripe settings
settings.post('/stripe', async (c) => {
  const adminUser = c.get('adminUser');

  // Only SUPER_ADMIN can update settings
  if (adminUser.role !== 'SUPER_ADMIN') {
    throw new ForbiddenError('Only super admin can update settings');
  }

  const body = await c.req.json();
  const { secretKey, publishableKey, webhookSecret } = stripeSettingsSchema.parse(body);

  // Validate Stripe keys by making a test API call
  try {
    const stripe = new Stripe(secretKey, {
      apiVersion: '2023-10-16',
    });
    await stripe.balance.retrieve();
  } catch (error) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_STRIPE_KEY',
        message: 'Invalid Stripe Secret Key. Please check your key and try again.',
      },
    }, 400);
  }

  // Save settings
  await prisma.$transaction([
    prisma.systemSetting.upsert({
      where: { key: 'stripe_secret_key' },
      update: { value: encrypt(secretKey), encrypted: true },
      create: { key: 'stripe_secret_key', value: encrypt(secretKey), encrypted: true },
    }),
    prisma.systemSetting.upsert({
      where: { key: 'stripe_publishable_key' },
      update: { value: publishableKey, encrypted: false },
      create: { key: 'stripe_publishable_key', value: publishableKey, encrypted: false },
    }),
    prisma.systemSetting.upsert({
      where: { key: 'stripe_webhook_secret' },
      update: { value: webhookSecret ? encrypt(webhookSecret) : '', encrypted: true },
      create: { key: 'stripe_webhook_secret', value: webhookSecret ? encrypt(webhookSecret) : '', encrypted: true },
    }),
  ]);

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'UPDATE_STRIPE_SETTINGS',
      resource: 'system_setting',
      details: { updated: ['stripe_secret_key', 'stripe_publishable_key', 'stripe_webhook_secret'] },
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    message: 'Stripe settings updated successfully',
  });
});

// Test Stripe connection
settings.post('/stripe/test', async (c) => {
  const adminUser = c.get('adminUser');

  if (adminUser.role !== 'SUPER_ADMIN') {
    throw new ForbiddenError('Only super admin can test settings');
  }

  const secretKeySetting = await prisma.systemSetting.findUnique({
    where: { key: 'stripe_secret_key' },
  });

  if (!secretKeySetting?.value) {
    return c.json({
      success: false,
      error: {
        code: 'NOT_CONFIGURED',
        message: 'Stripe is not configured yet',
      },
    }, 400);
  }

  try {
    const stripe = new Stripe(decrypt(secretKeySetting.value), {
      apiVersion: '2023-10-16',
    });
    const balance = await stripe.balance.retrieve();

    return c.json({
      success: true,
      data: {
        connected: true,
        balance: {
          available: balance.available.map(b => ({
            amount: b.amount / 100,
            currency: b.currency.toUpperCase(),
          })),
          pending: balance.pending.map(b => ({
            amount: b.amount / 100,
            currency: b.currency.toUpperCase(),
          })),
        },
      },
    });
  } catch (error) {
    return c.json({
      success: false,
      error: {
        code: 'CONNECTION_FAILED',
        message: error instanceof Error ? error.message : 'Failed to connect to Stripe',
      },
    }, 400);
  }
});

export default settings;
