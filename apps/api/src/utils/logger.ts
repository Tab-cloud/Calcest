import { env } from '../config/env';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const CURRENT_LEVEL = env.NODE_ENV === 'production' ? LOG_LEVELS.info : LOG_LEVELS.debug;

function formatMessage(level: LogLevel, message: string, meta?: Record<string, unknown>): string {
  const timestamp = new Date().toISOString();
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
}

export const logger = {
  debug(message: string, meta?: Record<string, unknown>) {
    if (LOG_LEVELS.debug >= CURRENT_LEVEL) {
      console.debug(formatMessage('debug', message, meta));
    }
  },

  info(message: string, meta?: Record<string, unknown>) {
    if (LOG_LEVELS.info >= CURRENT_LEVEL) {
      console.info(formatMessage('info', message, meta));
    }
  },

  warn(message: string, meta?: Record<string, unknown>) {
    if (LOG_LEVELS.warn >= CURRENT_LEVEL) {
      console.warn(formatMessage('warn', message, meta));
    }
  },

  error(message: string, error?: Error | unknown, meta?: Record<string, unknown>) {
    if (LOG_LEVELS.error >= CURRENT_LEVEL) {
      const errorMeta = error instanceof Error
        ? { ...meta, error: error.message, stack: error.stack }
        : { ...meta, error };
      console.error(formatMessage('error', message, errorMeta));
    }
  },
};
