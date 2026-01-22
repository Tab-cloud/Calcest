import { HTTPException } from 'hono/http-exception';
import logger from './logger.js';

// 自定义错误类
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

// 预定义错误
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
  }
}

export class StripeError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 500, 'STRIPE_ERROR', details);
  }
}

// 错误处理中间件
export function handleError(error: Error) {
  logger.error({
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
  });

  if (error instanceof AppError) {
    return {
      error: {
        message: error.message,
        code: error.code,
        details: error.details,
      },
      status: error.statusCode,
    };
  }

  if (error instanceof HTTPException) {
    return {
      error: {
        message: error.message,
      },
      status: error.status,
    };
  }

  // 未知错误
  return {
    error: {
      message: env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
    },
    status: 500,
  };
}
