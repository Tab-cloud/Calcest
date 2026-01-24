import { prisma } from '../config';
import { NotFoundError } from '../utils/error';

// Generate invoice HTML (can be converted to PDF using puppeteer or similar)
export async function generateInvoiceHtml(invoiceId: string, projectId: string): Promise<string> {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, projectId },
    include: {
      customer: true,
      order: {
        include: {
          product: true,
        },
      },
      subscription: {
        include: {
          product: true,
        },
      },
      project: true,
    },
  });

  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }

  const formatCurrency = (amount: number | any, currency: string) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: currency,
    }).format(Number(amount));
  };

  const formatDate = (date: Date | null) => {
    if (!date) return '-';
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(date));
  };

  // Determine line items
  const lineItems: { description: string; quantity: number; unitPrice: number; total: number }[] = [];

  if (invoice.order?.product) {
    lineItems.push({
      description: invoice.order.product.name,
      quantity: 1,
      unitPrice: Number(invoice.order.product.price),
      total: Number(invoice.order.amount),
    });
  } else if (invoice.subscription?.product) {
    const intervalLabels: Record<string, string> = {
      DAY: 'Daily',
      WEEK: 'Weekly',
      MONTH: 'Monthly',
      YEAR: 'Yearly',
    };
    const interval = invoice.subscription.product.interval || 'MONTH';
    lineItems.push({
      description: `${invoice.subscription.product.name} (${intervalLabels[interval]} Subscription)`,
      quantity: 1,
      unitPrice: Number(invoice.subscription.product.price),
      total: Number(invoice.amount),
    });
  } else {
    lineItems.push({
      description: 'Service Fee',
      quantity: 1,
      unitPrice: Number(invoice.amount),
      total: Number(invoice.amount),
    });
  }

  const statusColors: Record<string, string> = {
    DRAFT: '#6B7280',
    OPEN: '#F59E0B',
    PAID: '#10B981',
    VOID: '#EF4444',
    UNCOLLECTIBLE: '#EF4444',
  };

  const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>Invoice ${invoice.invoiceNo}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      font-size: 14px;
      line-height: 1.6;
      color: #333;
      background: #fff;
    }
    .invoice {
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #4F46E5;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      color: #4F46E5;
    }
    .invoice-title {
      text-align: right;
    }
    .invoice-title h1 {
      font-size: 32px;
      color: #333;
      margin-bottom: 5px;
    }
    .invoice-number {
      font-size: 16px;
      color: #666;
    }
    .status {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: bold;
      color: white;
      background: ${statusColors[invoice.status] || '#6B7280'};
      margin-top: 10px;
    }
    .info-section {
      display: flex;
      justify-content: space-between;
      margin-bottom: 40px;
    }
    .info-box {
      width: 45%;
    }
    .info-box h3 {
      font-size: 12px;
      text-transform: uppercase;
      color: #666;
      margin-bottom: 10px;
      letter-spacing: 1px;
    }
    .info-box p {
      margin-bottom: 5px;
    }
    .info-box .name {
      font-weight: bold;
      font-size: 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    th {
      background: #F3F4F6;
      padding: 12px;
      text-align: left;
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      color: #666;
      border-bottom: 2px solid #E5E7EB;
    }
    td {
      padding: 16px 12px;
      border-bottom: 1px solid #E5E7EB;
    }
    .text-right {
      text-align: right;
    }
    .totals {
      width: 300px;
      margin-left: auto;
    }
    .totals table {
      margin-bottom: 0;
    }
    .totals td {
      padding: 8px 12px;
      border: none;
    }
    .totals .total-row td {
      font-size: 18px;
      font-weight: bold;
      padding-top: 16px;
      border-top: 2px solid #333;
    }
    .footer {
      margin-top: 60px;
      padding-top: 20px;
      border-top: 1px solid #E5E7EB;
      text-align: center;
      color: #666;
      font-size: 12px;
    }
    .notes {
      background: #F9FAFB;
      padding: 20px;
      border-radius: 8px;
      margin-top: 30px;
    }
    .notes h4 {
      font-size: 14px;
      margin-bottom: 10px;
    }
    @media print {
      body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      .invoice { padding: 20px; }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div class="logo">
        Calcest
      </div>
      <div class="invoice-title">
        <h1>INVOICE</h1>
        <div class="invoice-number">${invoice.invoiceNo}</div>
        <div class="status">${invoice.status}</div>
      </div>
    </div>

    <div class="info-section">
      <div class="info-box">
        <h3>Bill To</h3>
        <p class="name">${invoice.customer.name || invoice.customer.email}</p>
        <p>${invoice.customer.email}</p>
        ${invoice.customer.phone ? `<p>${invoice.customer.phone}</p>` : ''}
      </div>
      <div class="info-box">
        <h3>Invoice Details</h3>
        <p><strong>Invoice Date:</strong> ${formatDate(invoice.createdAt)}</p>
        ${invoice.dueDate ? `<p><strong>Due Date:</strong> ${formatDate(invoice.dueDate)}</p>` : ''}
        ${invoice.paidAt ? `<p><strong>Paid Date:</strong> ${formatDate(invoice.paidAt)}</p>` : ''}
        <p><strong>Project:</strong> ${invoice.project.name}</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="text-right">Qty</th>
          <th class="text-right">Unit Price</th>
          <th class="text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${lineItems.map(item => `
          <tr>
            <td>${item.description}</td>
            <td class="text-right">${item.quantity}</td>
            <td class="text-right">${formatCurrency(item.unitPrice, invoice.currency)}</td>
            <td class="text-right">${formatCurrency(item.total, invoice.currency)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals">
      <table>
        <tr>
          <td>Subtotal</td>
          <td class="text-right">${formatCurrency(invoice.amount, invoice.currency)}</td>
        </tr>
        <tr>
          <td>Tax (0%)</td>
          <td class="text-right">${formatCurrency(0, invoice.currency)}</td>
        </tr>
        <tr class="total-row">
          <td>Total</td>
          <td class="text-right">${formatCurrency(invoice.amount, invoice.currency)}</td>
        </tr>
      </table>
    </div>

    <div class="notes">
      <h4>Notes</h4>
      <p>Thank you for your business. Please make payment by the due date.</p>
      <p>For questions, please contact support.</p>
    </div>

    <div class="footer">
      <p>This invoice was generated by Calcest Payment System</p>
      <p>Invoice ID: ${invoice.id}</p>
    </div>
  </div>
</body>
</html>
  `;

  return html;
}

// Generate invoice data for API response
export async function getInvoiceData(invoiceId: string, projectId: string) {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, projectId },
    include: {
      customer: true,
      order: {
        include: {
          product: true,
        },
      },
      subscription: {
        include: {
          product: true,
        },
      },
      project: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }

  return {
    id: invoice.id,
    invoiceNo: invoice.invoiceNo,
    status: invoice.status,
    amount: Number(invoice.amount),
    currency: invoice.currency,
    dueDate: invoice.dueDate,
    paidAt: invoice.paidAt,
    createdAt: invoice.createdAt,
    customer: {
      id: invoice.customer.id,
      name: invoice.customer.name,
      email: invoice.customer.email,
      phone: invoice.customer.phone,
    },
    project: invoice.project.name,
    order: invoice.order ? {
      id: invoice.order.id,
      orderNo: invoice.order.orderNo,
      product: invoice.order.product?.name,
    } : null,
    subscription: invoice.subscription ? {
      id: invoice.subscription.id,
      product: invoice.subscription.product?.name,
    } : null,
  };
}
