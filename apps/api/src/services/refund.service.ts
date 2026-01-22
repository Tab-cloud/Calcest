import { prisma } from '@/config/database.js';
import { stripeService } from './stripe.service.js';
import { NotFoundError, ValidationError, ConflictError } from '@/utils/error.js';
import { formatAmountToCents } from '@/utils/format.js';

/**
 * 退款服务
 */
export class RefundService {
  /**
   * 创建退款申请
   */
  async createRefund(params: {
    projectId: string;
    orderId: string;
    amount?: number;
    reason?: string;
    metadata?: Record<string, any>;
  }) {
    // 验证订单是否存在
    const order = await prisma.order.findFirst({
      where: {
        id: params.orderId,
        projectId: params.projectId,
      },
      include: {
        refunds: true,
      },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.status !== 'PAID') {
      throw new ValidationError('Can only refund paid orders');
    }

    // 检查是否已有待处理的退款
    const pendingRefund = order.refunds.find((r) => r.status === 'PENDING' || r.status === 'APPROVED');
    if (pendingRefund) {
      throw new ConflictError('A refund is already pending for this order');
    }

    // 计算退款金额（如果不指定，则全额退款）
    const refundAmount = params.amount ?? order.amount;

    if (refundAmount > order.amount) {
      throw new ValidationError('Refund amount cannot exceed order amount');
    }

    // 在数据库中创建退款记录
    const refund = await prisma.refund.create({
      data: {
        projectId: params.projectId,
        orderId: params.orderId,
        amount: refundAmount,
        currency: order.currency,
        reason: params.reason,
        status: 'PENDING',
        metadata: params.metadata,
      },
    });

    return refund;
  }

  /**
   * 获取退款详情
   */
  async getRefund(id: string) {
    const refund = await prisma.refund.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            customer: true,
          },
        },
        project: true,
      },
    });

    if (!refund) {
      throw new NotFoundError('Refund not found');
    }

    return refund;
  }

  /**
   * 获取退款列表
   */
  async getRefunds(params: {
    projectId: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const { skip, take, page, limit } = this.parsePagination(params);

    const where: any = {
      projectId: params.projectId,
    };

    if (params.status) {
      where.status = params.status.toUpperCase();
    }

    const [refunds, total] = await Promise.all([
      prisma.refund.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            include: {
              customer: true,
            },
          },
        },
      }),
      prisma.refund.count({ where }),
    ]);

    return {
      data: refunds,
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
   * 批准退款
   */
  async approveRefund(id: string, approvedBy: string, notes?: string) {
    const refund = await prisma.refund.findUnique({
      where: { id },
      include: { order: true },
    });

    if (!refund) {
      throw new NotFoundError('Refund not found');
    }

    if (refund.status !== 'PENDING') {
      throw new ValidationError('Refund is not in pending status');
    }

    // 在 Stripe 中创建退款
    const stripeRefund = await stripeService.createRefund({
      paymentIntentId: refund.order.stripePaymentIntentId,
      amount: formatAmountToCents(refund.amount, refund.currency),
      reason: refund.reason as any,
      metadata: {
        refundId: id,
        approvedBy,
        notes,
      },
    });

    // 更新退款状态
    const updated = await prisma.refund.update({
      where: { id },
      data: {
        status: 'APPROVED',
        stripeRefundId: stripeRefund.id,
        approvedBy,
      },
    });

    // 创建交易记录
    await this.createTransaction({
      projectId: refund.projectId,
      type: 'REFUND',
      stripeTransactionId: stripeRefund.id,
      amount: refund.amount,
      currency: refund.currency,
      status: stripeRefund.status,
      fee: 0, // Stripe 退款手续费通常是 0，或者从原退款中扣除
      netAmount: -refund.amount, // 负数表示退款
      description: `Refund for order ${refund.order.orderNumber}`,
    });

    return updated;
  }

  /**
   * 拒绝退款
   */
  async rejectRefund(id: string, rejectedReason: string) {
    const refund = await prisma.refund.findUnique({
      where: { id },
    });

    if (!refund) {
      throw new NotFoundError('Refund not found');
    }

    if (refund.status !== 'PENDING') {
      throw new ValidationError('Refund is not in pending status');
    }

    const updated = await prisma.refund.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectedReason,
      },
    });

    return updated;
  }

  /**
   * 处理 Webhook 事件
   */
  async handleWebhookEvent(event: any) {
    switch (event.type) {
      case 'charge.refund.updated':
        await this.handleRefundUpdated(event.data.object);
        break;
      case 'charge.refunded':
        await this.handleChargeRefunded(event.data.object);
        break;
      default:
        console.log(`Unhandled refund event: ${event.type}`);
    }
  }

  /**
   * 处理退款更新事件
   */
  private async handleRefundUpdated(stripeRefund: any) {
    const refund = await prisma.refund.findFirst({
      where: {
        stripeRefundId: stripeRefund.id,
      },
    });

    if (!refund) {
      console.log('Refund not found:', stripeRefund.id);
      return;
    }

    // 根据 Stripe 退款状态更新数据库
    let newStatus: string;
    switch (stripeRefund.status) {
      case 'succeeded':
        newStatus = 'SUCCEEDED';
        break;
      case 'failed':
        newStatus = 'FAILED';
        break;
      case 'pending':
        newStatus = 'APPROVED';
        break;
      default:
        newStatus = refund.status;
    }

    await prisma.refund.update({
      where: { id: refund.id },
      data: {
        status: newStatus,
      },
    });
  }

  /**
   * 处理退款完成事件
   */
  private async handleChargeRefunded(stripeCharge: any) {
    // 查找相关的退款记录
    const refund = await prisma.refund.findFirst({
      where: {
        stripeRefundId: {
          in: stripeCharge.refunds.data.map((r: any) => r.id),
        },
      },
    });

    if (refund) {
      await prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: 'SUCCEEDED',
        },
      });
    }
  }

  /**
   * 创建交易记录
   */
  private async createTransaction(params: {
    projectId: string;
    type: 'PAYMENT' | 'REFUND' | 'TRANSFER' | 'ADJUSTMENT';
    stripeTransactionId: string;
    amount: number;
    currency: string;
    status: string;
    fee?: number;
    netAmount?: number;
    description?: string;
  }) {
    await prisma.transaction.create({
      data: params,
    });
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

export const refundService = new RefundService();
