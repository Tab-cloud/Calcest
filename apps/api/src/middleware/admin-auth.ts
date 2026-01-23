import { Context, Next } from 'hono';
import jwt from 'jsonwebtoken';
import { prisma, env } from '../config';
import { UnauthorizedError, ForbiddenError } from '../utils/error';
import type { AdminUser, AdminRole } from '@prisma/client';

interface JwtPayload {
  userId: string;
  email: string;
  role: AdminRole;
}

declare module 'hono' {
  interface ContextVariableMap {
    adminUser: AdminUser;
  }
}

export async function adminAuth(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or invalid authorization header');
  }

  const token = authHeader.slice(7);

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
  } catch (error) {
    throw new UnauthorizedError('Invalid or expired token');
  }

  const adminUser = await prisma.adminUser.findUnique({
    where: { id: payload.userId },
  });

  if (!adminUser) {
    throw new UnauthorizedError('Admin user not found');
  }

  if (!adminUser.isActive) {
    throw new ForbiddenError('Admin account is disabled');
  }

  c.set('adminUser', adminUser);
  await next();
}

export function requireRole(...roles: AdminRole[]) {
  return async (c: Context, next: Next) => {
    const adminUser = c.get('adminUser');

    if (!adminUser) {
      throw new UnauthorizedError('Admin authentication required');
    }

    if (!roles.includes(adminUser.role)) {
      throw new ForbiddenError('Insufficient permissions');
    }

    await next();
  };
}

export function generateToken(user: AdminUser): string {
  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}
