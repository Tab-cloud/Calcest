import { z } from 'zod';

// 环境变量验证模式
const envSchema = z.object({
  // 应用配置
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_NAME: z.string().default('Calcest'),
  API_PORT: z.string().transform(Number).default('3000'),
  APP_URL: z.string().url().default('http://localhost:3000'),

  // 数据库配置
  DATABASE_URL: z.string().url(),

  // Redis 配置
  REDIS_URL: z.string().default('redis://localhost:6379'),

  // Stripe 配置
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_API_VERSION: z.string().default('2023-10-16'),

  // JWT 配置
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // API Key 配置
  API_KEY_SALT: z.string().min(16),

  // 加密配置
  ENCRYPTION_KEY: z.string().length(32).optional(),

  // CORS 配置
  CORS_ORIGINS: z.string().default('*'),

  // 限流配置
  RATE_LIMIT_MAX: z.string().transform(Number).default('100'),

  // 日志配置
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  LOG_FILE_PATH: z.string().default('./logs'),

  // 邮件配置（可选）
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().transform(Number).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().optional(),
});

// 验证并导出环境变量
export const env = envSchema.parse(process.env);

// 导出类型
export type Env = z.infer<typeof envSchema>;
