import { MiddlewareHandler } from 'hono';
import { logger } from '@/utils/logger.js';
import { handleError } from '@/utils/error.js';

/**
 * 全局错误处理中间件
 */
export const errorHandler: MiddlewareHandler = async (c, next) => {
  try {
    await next();
  } catch (error: any) {
    const result = handleError(error);

    logger.error({
      error: result,
      request: {
        method: c.req.method,
        url: c.req.url,
        headers: c.req.header(),
      },
    });

    return c.json(
      {
        success: false,
        ...result.error,
      },
      result.status
    );
  }
};
