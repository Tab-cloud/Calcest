import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../../config';
import { adminAuth } from '../../middleware/admin-auth';
import { NotFoundError, BadRequestError } from '../../utils/error';

const products = new Hono();

// All routes require admin auth
products.use('*', adminAuth);

// Create product schema
const createProductSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  name: z.string().min(1, 'Product name is required').max(200),
  description: z.string().optional().nullable(),
  price: z.number().positive('Price must be positive'),
  currency: z.string().length(3).default('CNY'),
  type: z.enum(['ONE_TIME', 'RECURRING']),
  interval: z.enum(['DAY', 'WEEK', 'MONTH', 'YEAR']).optional().nullable(),
  metadata: z.record(z.any()).optional().nullable(),
});

// Update product schema
const updateProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().optional().nullable(),
  price: z.number().positive().optional(),
  currency: z.string().length(3).optional(),
  type: z.enum(['ONE_TIME', 'RECURRING']).optional(),
  interval: z.enum(['DAY', 'WEEK', 'MONTH', 'YEAR']).optional().nullable(),
  isActive: z.boolean().optional(),
  metadata: z.record(z.any()).optional().nullable(),
});

// List all products (with optional project filter)
products.get('/', async (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const projectId = c.req.query('projectId');
  const type = c.req.query('type');
  const isActive = c.req.query('isActive');
  const skip = (page - 1) * limit;

  const where: any = {};
  if (projectId) where.projectId = projectId;
  if (type) where.type = type;
  if (isActive !== undefined) where.isActive = isActive === 'true';

  const [productsList, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        project: {
          select: { id: true, name: true },
        },
        _count: {
          select: {
            orders: true,
            subscriptions: true,
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return c.json({
    success: true,
    data: productsList.map(p => ({
      id: p.id,
      projectId: p.projectId,
      projectName: p.project.name,
      name: p.name,
      description: p.description,
      price: Number(p.price),
      currency: p.currency,
      type: p.type,
      interval: p.interval,
      isActive: p.isActive,
      metadata: p.metadata,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      orderCount: p._count.orders,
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

// Get single product
products.get('/:id', async (c) => {
  const id = c.req.param('id');

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      project: {
        select: { id: true, name: true },
      },
      _count: {
        select: {
          orders: true,
          subscriptions: true,
        },
      },
    },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return c.json({
    success: true,
    data: {
      id: product.id,
      projectId: product.projectId,
      projectName: product.project.name,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      currency: product.currency,
      type: product.type,
      interval: product.interval,
      stripeId: product.stripeId,
      stripePriceId: product.stripePriceId,
      isActive: product.isActive,
      metadata: product.metadata,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      orderCount: product._count.orders,
      subscriptionCount: product._count.subscriptions,
    },
  });
});

// Create product
products.post('/', async (c) => {
  const adminUser = c.get('adminUser');
  const body = await c.req.json();
  const data = createProductSchema.parse(body);

  // Verify project exists
  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  // Validate interval for recurring products
  if (data.type === 'RECURRING' && !data.interval) {
    throw new BadRequestError('Billing interval is required for recurring products');
  }

  const product = await prisma.product.create({
    data: {
      projectId: data.projectId,
      name: data.name,
      description: data.description || null,
      price: data.price,
      currency: data.currency || 'CNY',
      type: data.type,
      interval: data.type === 'RECURRING' ? data.interval : null,
      metadata: data.metadata || null,
      isActive: true,
    },
    include: {
      project: {
        select: { name: true },
      },
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'CREATE_PRODUCT',
      resource: 'product',
      resourceId: product.id,
      details: { name: data.name, projectId: data.projectId },
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    data: {
      id: product.id,
      projectId: product.projectId,
      projectName: product.project.name,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      currency: product.currency,
      type: product.type,
      interval: product.interval,
      isActive: product.isActive,
      createdAt: product.createdAt,
    },
  }, 201);
});

// Update product
products.patch('/:id', async (c) => {
  const adminUser = c.get('adminUser');
  const id = c.req.param('id');
  const body = await c.req.json();
  const updates = updateProductSchema.parse(body);

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  // Validate interval for recurring products
  const newType = updates.type || product.type;
  if (newType === 'RECURRING' && !updates.interval && !product.interval) {
    throw new BadRequestError('Billing interval is required for recurring products');
  }

  // Clear interval if changing to one-time
  if (updates.type === 'ONE_TIME') {
    updates.interval = null;
  }

  const updatedProduct = await prisma.product.update({
    where: { id },
    data: updates,
    include: {
      project: {
        select: { name: true },
      },
    },
  });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'UPDATE_PRODUCT',
      resource: 'product',
      resourceId: id,
      details: updates,
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    data: {
      id: updatedProduct.id,
      projectId: updatedProduct.projectId,
      projectName: updatedProduct.project.name,
      name: updatedProduct.name,
      description: updatedProduct.description,
      price: Number(updatedProduct.price),
      currency: updatedProduct.currency,
      type: updatedProduct.type,
      interval: updatedProduct.interval,
      isActive: updatedProduct.isActive,
      updatedAt: updatedProduct.updatedAt,
    },
  });
});

// Delete product
products.delete('/:id', async (c) => {
  const adminUser = c.get('adminUser');
  const id = c.req.param('id');

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          orders: true,
          subscriptions: true,
        },
      },
    },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  // Prevent deletion if product has orders or subscriptions
  if (product._count.orders > 0 || product._count.subscriptions > 0) {
    throw new BadRequestError('Cannot delete product with existing orders or subscriptions. Please deactivate instead.');
  }

  await prisma.product.delete({ where: { id } });

  // Create audit log
  await prisma.auditLog.create({
    data: {
      adminUserId: adminUser.id,
      action: 'DELETE_PRODUCT',
      resource: 'product',
      resourceId: id,
      details: { name: product.name },
      ipAddress: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP'),
    },
  });

  return c.json({
    success: true,
    message: 'Product deleted successfully',
  });
});

// Get products by project (for dropdown selection)
products.get('/by-project/:projectId', async (c) => {
  const projectId = c.req.param('projectId');

  const productsList = await prisma.product.findMany({
    where: {
      projectId,
      isActive: true,
    },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      price: true,
      currency: true,
      type: true,
      interval: true,
    },
  });

  return c.json({
    success: true,
    data: productsList.map(p => ({
      ...p,
      price: Number(p.price),
    })),
  });
});

export default products;
