import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

const SALT_ROUNDS = 12;
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'calcest32charencryptionkey123456';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateApiKey(): string {
  return `pk_${generateRandomString(32)}`;
}

export function generateSecretKey(): string {
  return `sk_${generateRandomString(32)}`;
}

export function generateRandomString(length: number): string {
  return crypto.randomBytes(length).toString('base64url').slice(0, length);
}

export function generateUUID(): string {
  return uuidv4();
}

export function generateOrderNo(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = generateRandomString(6).toUpperCase();
  return `ORD-${timestamp}-${random}`;
}

export function generateInvoiceNo(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = generateRandomString(6).toUpperCase();
  return `INV-${timestamp}-${random}`;
}

export function generateRefundNo(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = generateRandomString(6).toUpperCase();
  return `REF-${timestamp}-${random}`;
}

// Encrypt sensitive data
export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

// Decrypt sensitive data
export function decrypt(encryptedText: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':');

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
