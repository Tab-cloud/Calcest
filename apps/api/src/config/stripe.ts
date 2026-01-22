import Stripe from 'stripe';
import { env } from './env.js';

// 创建 Stripe 实例
export const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: env.STRIPE_API_VERSION as Stripe.LatestApiVersion,
  typescript: true,
  appInfo: {
    name: env.APP_NAME,
    version: '1.0.0',
    url: env.APP_URL,
  },
});
