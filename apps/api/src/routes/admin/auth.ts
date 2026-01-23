import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../../config';
import { adminAuth, generateToken } from '../../middleware/admin-auth';
import { verifyPassword } from '../../utils/crypto';
import { UnauthorizedError } from '../../utils/error';

const auth = new Hono();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// Login
auth.post('/login', async (c) => {
  const body = await c.req.json();
  const { email, password } = loginSchema.parse(body);

  const adminUser = await prisma.adminUser.findUnique({
    where: { email },
  });

  if (!adminUser) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!adminUser.isActive) {
    throw new UnauthorizedError('Account is disabled');
  }

  const isValid = await verifyPassword(password, adminUser.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  // Update last login
  await prisma.adminUser.update({
    where: { id: adminUser.id },
    data: { lastLoginAt: new Date() },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'LOGIN',
      resource: 'admin_user',
      resourceId: adminUser.id,
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  const token = generateToken(adminUser);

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
});

// Get current user
auth.get('/me', adminAuth, async (c) => {
  const adminUser = c.get('adminUser');

  return c.json({
    success: true,
    data: {
      id: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: adminUser.role,
      lastLoginAt: adminUser.lastLoginAt,
    },
  });
});

// Change password
auth.post('/change-password', adminAuth, async (c) => {
  const adminUser = c.get('adminUser');
  const body = await c.req.json();

  const schema = z.object({
    currentPassword: z.string(),
    newPassword: z.string().min(6),
  });

  const { currentPassword, newPassword } = schema.parse(body);

  const isValid = await verifyPassword(currentPassword, adminUser.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  const { hashPassword } = await import('../../utils/crypto');
  const passwordHash = await hashPassword(newPassword);

  await prisma.adminUser.update({
    where: { id: adminUser.id },
    data: { passwordHash },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'CHANGE_PASSWORD',
      resource: 'admin_user',
      resourceId: adminUser.id,
    },
  });

  return c.json({
    success: true,
    message: 'Password changed successfully',
  });
});

export default auth;
