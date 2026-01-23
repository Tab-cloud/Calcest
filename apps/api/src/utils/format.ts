import { Decimal } from '@prisma/client/runtime/library';

export function formatCurrency(amount: number | Decimal, currency: string = 'CNY'): string {
  const numAmount = typeof amount === 'number' ? amount : Number(amount);

  const formatter = new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: currency,
  });

  return formatter.format(numAmount);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString();
}

export function formatDateLocal(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function toDecimal(value: number | string): Decimal {
  return new Decimal(value);
}

export function decimalToNumber(value: Decimal): number {
  return Number(value);
}

export function sanitizeObject<T extends Record<string, unknown>>(obj: T): T {
  const sanitized = { ...obj };
  for (const key of Object.keys(sanitized)) {
    if (sanitized[key] === undefined) {
      delete sanitized[key];
    }
  }
  return sanitized;
}
