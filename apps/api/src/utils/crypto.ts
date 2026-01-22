import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'crypto';
import { env } from '@/config/index.js';

/**
 * 生成哈希值
 */
export function hash(input: string, algorithm: string = 'sha256'): string {
  return createHash(algorithm).update(input).digest('hex');
}

/**
 * 生成随机字符串
 */
export function randomString(length: number = 32): string {
  return randomBytes(length).toString('base64').slice(0, length);
}

/**
 * 生成 API Key
 */
export function generateApiKey(): string {
  const prefix = 'ck_';
  const key = randomBytes(32).toString('base64').replace(/[+/=]/g, '').slice(0, 32);
  return `${prefix}${key}`;
}

/**
 * 哈希 API Key（用于存储）
 */
export function hashApiKey(apiKey: string): string {
  return hash(`${env.API_KEY_SALT}${apiKey}`);
}

/**
 * 验证 API Key
 */
export function verifyApiKey(apiKey: string, hashedKey: string): boolean {
  return hashApiKey(apiKey) === hashedKey;
}

/**
 * 加密数据（需要 ENCRYPTION_KEY）
 */
export function encrypt(text: string): string {
  if (!env.ENCRYPTION_KEY) {
    throw new Error('ENCRYPTION_KEY is not configured');
  }

  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-cbc', Buffer.from(env.ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * 解密数据
 */
export function decrypt(encryptedText: string): string {
  if (!env.ENCRYPTION_KEY) {
    throw new Error('ENCRYPTION_KEY is not configured');
  }

  const parts = encryptedText.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encrypted = parts[1];
  const decipher = createDecipheriv('aes-256-cbc', Buffer.from(env.ENCRYPTION_KEY), iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
