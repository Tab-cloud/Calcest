import { Context, Next } from 'hono';
import { UnauthorizedError, NotFoundError } from '@/utils/error.js';
import { prisma } from '@/config/index.js';
import { logger } from '@/utils/logger.js';

/**
 * API Key 认证中间件（用于公共 API）
 */
export async function apiKeyAuth(c: Context, next: Next) {
  const apiKey = c.req.header('X-API-Key');

  if (!apiKey) {
    throw new UnauthorizedError('API Key is required');
  }

  // 查找项目
  const project = await prisma.project.findUnique({
    where: { apiKey: apiKey },
  });

  if (!project) {
    throw new UnauthorizedError('Invalid API Key');
  }

  if (project.status !== 'ACTIVE') {
    throw new UnauthorizedError('Project is inactive');
  }

  // 将项目信息存储到上下文
  c.set('project', project);

  logger.debug({
    message: 'API Key authenticated',
    projectId: project.id,
    projectCode: project.code,
  });

  await next();
}

/**
 * JWT 认证中间件（用于管理 API）
 */
export async function jwtAuth(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authorization token is required');
  }

  const token = authHeader.substring(7);

  try {
    const jwt = await import('jsonwebtoken');
    const { env } = await import('@/config/index.js');

    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      adminUserId: string;
      email: string;
      role: string;
    };

    // 查找管理员用户
    const adminUser = await prisma.adminUser.findUnique({
      where: { id: decoded.adminUserId },
    });

    if (!adminUser) {
      throw new UnauthorizedError('User not found');
    }

    if (adminUser.status !== 'ACTIVE') {
      throw new UnauthorizedError('User is inactive');
    }

    // 将用户信息存储到上下文
    c.set('adminUser', adminUser);

    logger.debug({
      message: 'Admin authenticated',
      adminUserId: adminUser.id,
      email: adminUser.email,
    });

    await next();
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError') {
      throw new UnauthorizedError('Invalid token');
    }
    if (error.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Token expired');
    }
    throw error;
  }
}

/**
 * 角色权限检查中间件
 */
export function requireRole(...roles: string[]) {
  return async (c: Context, next: Next) => {
    const adminUser = c.get('adminUser');

    if (!adminUser) {
      throw new UnauthorizedError('Not authenticated');
    }

    if (!roles.includes(adminUser.role)) {
      throw new UnauthorizedError('Insufficient permissions');
    }

    await next();
  };
}
