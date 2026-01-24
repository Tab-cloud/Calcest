import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../../config';
import { apiKeyAuth } from '../../middleware/auth';
import { NotFoundError } from '../../utils/error';
import { paginationSchema } from '../../utils/pagination';

const products = new Hono();

// All routes require API key auth
products.use('/*', apiKeyAuth);

// List all active products/prices for the project
products.get('/', async (c) => {
  const project = c.get('project');
  const query = c.req.query();
  const { page, limit } = paginationSchema.parse(query);
  const skip = (page - 1) * limit;

  // Filter parameters
  const type = query.type as 'ONE_TIME' | 'RECURRING' | undefined;
  const currency = query.currency;

  const where: any = {
    projectId: project.id,
    isActive: true,
  };

  if (type) where.type = type;
  if (currency) where.currency = currency.toUpperCase();

  const [productsList, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        currency: true,
        type: true,
        interval: true,
        metadata: true,
        createdAt: true,
      },
    }),
    prisma.product.count({ where }),
  ]);

  return c.json({
    success: true,
    data: productsList.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      price: Number(p.price),
      currency: p.currency,
      type: p.type,
      interval: p.interval,
      metadata: p.metadata,
      createdAt: p.createdAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Get single product by ID
products.get('/:id', async (c) => {
  const project = c.get('project');
  const productId = c.req.param('id');

  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      projectId: project.id,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      currency: true,
      type: true,
      interval: true,
      metadata: true,
      createdAt: true,
    },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return c.json({
    success: true,
    data: {
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      currency: product.currency,
      type: product.type,
      interval: product.interval,
      metadata: product.metadata,
      createdAt: product.createdAt,
    },
  });
});

export default products;
