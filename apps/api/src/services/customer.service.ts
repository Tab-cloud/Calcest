import { prisma } from '@/config/database.js';
import { stripeService } from './stripe.service.js';
import { NotFoundError, ConflictError } from '@/utils/error.js';
import { generateApiKey, hashApiKey } from '@/utils/crypto.js';

/**
 * 客户服务
 */
export class CustomerService {
  /**
   * 创建客户
   */
  async createCustomer(params: {
    projectId: string;
    email: string;
    name?: string;
    phone?: string;
    metadata?: Record<string, any>;
  }) {
    // 检查邮箱是否已存在
    const existing = await prisma.customer.findFirst({
      where: {
        projectId: params.projectId,
        email: params.email,
      },
    });

    if (existing) {
      throw new ConflictError('Customer with this email already exists');
    }

    // 在 Stripe 中创建客户
    const stripeCustomer = await stripeService.createCustomer({
      email: params.email,
      name: params.name,
      metadata: {
        projectId: params.projectId,
        ...params.metadata,
      },
    });

    // 在数据库中创建客户
    const customer = await prisma.customer.create({
      data: {
        projectId: params.projectId,
        stripeCustomerId: stripeCustomer.id,
        email: params.email,
        name: params.name,
        phone: params.phone,
        metadata: params.metadata,
      },
    });

    return customer;
  }

  /**
   * 获取客户详情
   */
  async getCustomer(id: string) {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        subscriptions: {
          where: { status: 'ACTIVE' },
        },
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return customer;
  }

  /**
   * 获取客户列表
   */
  async getCustomers(params: {
    projectId: string;
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const { skip, take, page, limit } = this.parsePagination(params);

    const where: any = {
      projectId: params.projectId,
    };

    if (params.search) {
      where.OR = [
        { email: { contains: params.search, mode: 'insensitive' } },
        { name: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customer.count({ where }),
    ]);

    return {
      data: customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * 更新客户
   */
  async updateCustomer(id: string, params: {
    email?: string;
    name?: string;
    phone?: string;
    metadata?: Record<string, any>;
  }) {
    const customer = await prisma.customer.findUnique({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // 更新 Stripe 客户
    if (params.email || params.name) {
      await stripeService.getCustomer(customer.stripeCustomerId);
      // TODO: 调用 Stripe API 更新客户
    }

    // 更新数据库
    const updated = await prisma.customer.update({
      where: { id },
      data: params,
    });

    return updated;
  }

  /**
   * 删除客户
   */
  async deleteCustomer(id: string) {
    const customer = await prisma.customer.findUnique({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    await prisma.customer.delete({
      where: { id },
    });

    return { success: true };
  }

  /**
   * 解析分页参数
   */
  private parsePagination(params: { page?: number; limit?: number }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    return { skip, take: limit, page, limit };
  }
}

export const customerService = new CustomerService();
