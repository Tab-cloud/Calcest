import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../../config';
import { adminAuth } from '../../middleware/admin-auth';
import { NotFoundError, BadRequestError } from '../../utils/error';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

const projects = new Hono();

// All routes require admin auth
projects.use('*', adminAuth);

// Generate API key
function generateApiKey(): string {
  return `pk_${crypto.randomBytes(24).toString('hex')}`;
}

// Generate Secret key
function generateSecretKey(): string {
  return `sk_${crypto.randomBytes(32).toString('hex')}`;
}

// Create project schema
const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100),
  webhookUrl: z.string().url('Project URL must be a valid URL'),
});

// Update project schema
const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  webhookUrl: z.string().url('Project URL must be a valid URL').optional(),
  isActive: z.boolean().optional(),
});

// List all projects
projects.get('/', async (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const skip = (page - 1) * limit;

  const [projectsList, total] = await Promise.all([
    prisma.project.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            customers: true,
            orders: true,
            products: true,
            subscriptions: true,
          },
        },
      },
    }),
    prisma.project.count(),
  ]);

  return c.json({
    success: true,
    data: projectsList.map(p => ({
      id: p.id,
      name: p.name,
      apiKey: p.apiKey,
      secretKey: p.secretKey.substring(0, 10) + '****',
      webhookUrl: p.webhookUrl,
      isActive: p.isActive,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      customerCount: p._count.customers,
      orderCount: p._count.orders,
      productCount: p._count.products,
      subscriptionCount: p._count.subscriptions,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Get single project
projects.get('/:id', async (c) => {
  const id = c.req.param('id');

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          customers: true,
          orders: true,
          products: true,
          subscriptions: true,
        },
      },
    },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  return c.json({
    success: true,
    data: {
      id: project.id,
      name: project.name,
      apiKey: project.apiKey,
      secretKey: project.secretKey,
      webhookUrl: project.webhookUrl,
      isActive: project.isActive,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      customerCount: project._count.customers,
      orderCount: project._count.orders,
      productCount: project._count.products,
      subscriptionCount: project._count.subscriptions,
    },
  });
});

// Create project
projects.post('/', async (c) => {
  const adminUser = c.get('adminUser');
  const body = await c.req.json();
  const { name, webhookUrl } = createProjectSchema.parse(body);

  const apiKey = generateApiKey();
  const secretKey = generateSecretKey();

  const project = await prisma.project.create({
    data: {
      name,
      apiKey,
      secretKey,
      webhookUrl,
      isActive: true,
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'CREATE_PROJECT',
      resource: 'project',
      resourceId: project.id,
      details: { name },
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    data: {
      id: project.id,
      name: project.name,
      apiKey: project.apiKey,
      secretKey: project.secretKey,
      webhookUrl: project.webhookUrl,
      isActive: project.isActive,
      createdAt: project.createdAt,
    },
  }, 201);
});

// Update project
projects.patch('/:id', async (c) => {
  const adminUser = c.get('adminUser');
  const id = c.req.param('id');
  const body = await c.req.json();
  const updates = updateProjectSchema.parse(body);

  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) {
    throw new NotFoundError('Project not found');
  }

  const updatedProject = await prisma.project.update({
    where: { id },
    data: updates,
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'UPDATE_PROJECT',
      resource: 'project',
      resourceId: id,
      details: updates,
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    data: {
      id: updatedProject.id,
      name: updatedProject.name,
      apiKey: updatedProject.apiKey,
      webhookUrl: updatedProject.webhookUrl,
      isActive: updatedProject.isActive,
      updatedAt: updatedProject.updatedAt,
    },
  });
});

// Regenerate API keys
projects.post('/:id/regenerate-keys', async (c) => {
  const adminUser = c.get('adminUser');
  const id = c.req.param('id');

  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) {
    throw new NotFoundError('Project not found');
  }

  const newApiKey = generateApiKey();
  const newSecretKey = generateSecretKey();

  const updatedProject = await prisma.project.update({
    where: { id },
    data: {
      apiKey: newApiKey,
      secretKey: newSecretKey,
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'REGENERATE_PROJECT_KEYS',
      resource: 'project',
      resourceId: id,
      details: { projectName: project.name },
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    data: {
      apiKey: updatedProject.apiKey,
      secretKey: updatedProject.secretKey,
    },
  });
});

// Delete project
projects.delete('/:id', async (c) => {
  const adminUser = c.get('adminUser');
  const id = c.req.param('id');

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          customers: true,
          orders: true,
          subscriptions: true,
          invoices: true,
          refunds: true,
          transactions: true,
        },
      },
    },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  // Prevent deletion if project has business data
  const hasBusinessData =
    project._count.customers > 0 ||
    project._count.orders > 0 ||
    project._count.subscriptions > 0 ||
    project._count.invoices > 0 ||
    project._count.refunds > 0 ||
    project._count.transactions > 0;

  if (hasBusinessData) {
    throw new BadRequestError('Cannot delete project with existing business data (customers, orders, subscriptions, etc.). Please deactivate instead.');
  }

  // Delete related data that doesn't contain business information
  await prisma.$transaction(async (tx) => {
    // Delete API logs
    await tx.apiLog.deleteMany({ where: { projectId: id } });
    // Delete products
    await tx.product.deleteMany({ where: { projectId: id } });
    // Delete the project
    await tx.project.delete({ where: { id } });
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'DELETE_PROJECT',
      resource: 'project',
      resourceId: id,
      details: { name: project.name },
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    message: 'Project deleted successfully',
  });
});

export default projects;
