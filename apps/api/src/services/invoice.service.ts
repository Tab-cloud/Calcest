import { prisma } from '@/config/database.js';
import { stripeService } from './stripe.service.js';
import { NotFoundError, ValidationError } from '@/utils/error.js';
import { generateInvoiceNumber } from '@/utils/format.js';

/**
 * 发票服务
 */
export class InvoiceService {
  /**
   * 创建发票
   */
  async createInvoice(params: {
    projectId: string;
    customerId: string;
    orderId?: string;
    dueDate?: Date;
    items: Array<{
      description: string;
      quantity: number;
      unitPrice: number;
    }>;
    notes?: string;
    metadata?: Record<string, any>;
  }) {
    // 验证客户是否存在
    const customer = await prisma.customer.findFirst({
      where: {
        id: params.customerId,
        projectId: params.projectId,
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // 计算总金额
    let subtotal = 0;
    params.items.forEach((item) => {
      subtotal += item.quantity * item.unitPrice;
    });

    const tax = subtotal * 0; // TODO: 实现税率计算
    const total = subtotal + tax;

    // 生成发票号
    const invoiceNumber = generateInvoiceNumber();

    // 在数据库中创建发票
    const invoice = await prisma.invoice.create({
      data: {
        projectId: params.projectId,
        customerId: params.customerId,
        orderId: params.orderId,
        invoiceNumber,
        amount: subtotal,
        tax,
        total,
        currency: 'USD', // TODO: 从客户或项目获取货币
        status: 'DRAFT',
        dueDate: params.dueDate,
        notes: params.notes,
        metadata: {
          items: params.items,
          ...params.metadata,
        },
      },
    });

    return invoice;
  }

  /**
   * 获取发票详情
   */
  async getInvoice(id: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        project: true,
        order: true,
      },
    });

    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    return invoice;
  }

  /**
   * 获取发票列表
   */
  async getInvoices(params: {
    projectId: string;
    customerId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const { skip, take, page, limit } = this.parsePagination(params);

    const where: any = {
      projectId: params.projectId,
    };

    if (params.customerId) {
      where.customerId = params.customerId;
    }

    if (params.status) {
      where.status = params.status.toUpperCase();
    }

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          order: true,
        },
      }),
      prisma.invoice.count({ where }),
    ]);

    return {
      data: invoices,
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
   * 发送发票
   */
  async sendInvoice(id: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    if (invoice.status === 'SENT' || invoice.status === 'PAID') {
      throw new ValidationError('Invoice has already been sent');
    }

    // 更新状态为已发送
    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    // TODO: 发送邮件通知客户

    return updated;
  }

  /**
   * 标记发票为已支付
   */
  async markAsPaid(id: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
    });

    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });

    return updated;
  }

  /**
   * 作废发票
   */
  async voidInvoice(id: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
    });

    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    if (invoice.status === 'PAID') {
      throw new ValidationError('Cannot void a paid invoice');
    }

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status: 'VOID',
      },
    });

    return updated;
  }

  /**
   * 生成发票 PDF
   */
  async generatePdf(id: string) {
    const invoice = await this.getInvoice(id);

    // TODO: 实现真实的 PDF 生成
    // 可以使用 pdfkit、puppeteer 等库

    const pdfUrl = `https://calcest.com/invoices/${invoice.invoiceNumber}.pdf`;

    // 更新发票记录
    await prisma.invoice.update({
      where: { id },
      data: { pdfUrl },
    });

    return {
      url: pdfUrl,
      invoice,
    };
  }

  /**
   * 处理 Webhook 事件
   */
  async handleWebhookEvent(event: any) {
    switch (event.type) {
      case 'invoice.paid':
        await this.handleInvoicePaid(event.data.object);
        break;
      case 'invoice.payment_failed':
        await this.handleInvoicePaymentFailed(event.data.object);
        break;
      default:
        console.log(`Unhandled invoice event: ${event.type}`);
    }
  }

  /**
   * 处理发票支付成功事件
   */
  private async handleInvoicePaid(stripeInvoice: any) {
    const invoice = await prisma.invoice.findFirst({
      where: {
        stripeInvoiceId: stripeInvoice.id,
      },
    });

    if (!invoice) {
      console.log('Invoice not found:', stripeInvoice.id);
      return;
    }

    await prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });
  }

  /**
   * 处理发票支付失败事件
   */
  private async handleInvoicePaymentFailed(stripeInvoice: any) {
    const invoice = await prisma.invoice.findFirst({
      where: {
        stripeInvoiceId: stripeInvoice.id,
      },
    });

    if (!invoice) {
      console.log('Invoice not found:', stripeInvoice.id);
      return;
    }

    // TODO: 发送支付失败通知
    console.log('Invoice payment failed:', invoice.invoiceNumber);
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

export const invoiceService = new InvoiceService();
