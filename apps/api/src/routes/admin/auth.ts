import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { prisma } from '@/config/database.js';
import { UnauthorizedError, NotFoundError } from '@/utils/error.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '@/config/index.js';
import { jwtAuth } from '@/middleware/auth.js';

const auth = new Hono();

/**
 * 管理员登录
 */
auth.post(
  '/login',
  zValidator(
    'json',
    z.object({
      email: z.string().email(),
      password: z.string().min(6),
    })
  ),
  async (c) => {
    const body = c.req.valid('json');

    // 查找管理员用户
    const adminUser = await prisma.adminUser.findUnique({
      where: {
        email: body.email,
      },
    });

    if (!adminUser) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (adminUser.status !== 'ACTIVE') {
      throw new UnauthorizedError('Account is inactive');
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(body.password, adminUser.passwordHash);

    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // 生成 JWT Token
    const token = jwt.sign(
      {
        adminUserId: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
      },
      env.JWT_SECRET,
      {
        expiresIn: env.JWT_EXPIRES_IN,
      }
    );

    // 更新最后登录时间
    await prisma.adminUser.update({
      where: { id: adminUser.id },
      data: {
        lastLoginAt: new Date(),
      },
    });

    return c.json({
      success: true,
      data: {
        token,
        user: {
          id: adminUser.id,
          email: adminUser.email,
          name: adminUser.name,
          role: adminUser.role,
        },
      },
    });
  }
);

/**
 * 获取当前用户信息
 */
auth.get('/me', jwtAuth, async (c) => {
  const adminUser = c.get('adminUser');

  return c.json({
    success: true,
    data: {
      id: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: adminUser.role,
    },
  });
});

/**
 * 登出（客户端删除 Token 即可）
 */
auth.post('/logout', async (c) => {
  return c.json({
    success: true,
    message: 'Logged out successfully',
  });
});

export default auth;
