import { env } from '../config';
import { logger } from '../utils/logger';

// Email configuration from environment
const emailConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  user: process.env.SMTP_USER || '',
  password: process.env.SMTP_PASSWORD || '',
  from: process.env.SMTP_FROM || 'noreply@calcest.com',
};

// Check if email is configured
export function isEmailEnabled(): boolean {
  return !!(emailConfig.user && emailConfig.password);
}

// Email templates
const templates = {
  paymentSuccess: (data: { customerName: string; amount: string; orderNo: string; productName?: string }) => ({
    subject: `Payment Confirmed - Order #${data.orderNo}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
          .amount { font-size: 24px; font-weight: bold; color: #4F46E5; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Payment Successful</h1>
          </div>
          <div class="content">
            <p>Dear ${data.customerName},</p>
            <p>Thank you for your payment. Your transaction has been completed successfully.</p>
            <p><strong>Order Number:</strong> ${data.orderNo}</p>
            ${data.productName ? `<p><strong>Product:</strong> ${data.productName}</p>` : ''}
            <p><strong>Amount Paid:</strong> <span class="amount">${data.amount}</span></p>
            <p>If you have any questions, please don't hesitate to contact us.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Calcest Payment System</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  refundProcessed: (data: { customerName: string; amount: string; refundNo: string; orderNo: string; reason?: string }) => ({
    subject: `Refund Processed - #${data.refundNo}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #059669; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
          .amount { font-size: 24px; font-weight: bold; color: #059669; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Refund Processed</h1>
          </div>
          <div class="content">
            <p>Dear ${data.customerName},</p>
            <p>Your refund request has been processed successfully.</p>
            <p><strong>Refund Number:</strong> ${data.refundNo}</p>
            <p><strong>Original Order:</strong> ${data.orderNo}</p>
            <p><strong>Refund Amount:</strong> <span class="amount">${data.amount}</span></p>
            ${data.reason ? `<p><strong>Reason:</strong> ${data.reason}</p>` : ''}
            <p>The refund will be credited to your original payment method within 5-10 business days.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Calcest Payment System</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  invoiceCreated: (data: { customerName: string; amount: string; invoiceNo: string; dueDate?: string; items?: string[] }) => ({
    subject: `Invoice #${data.invoiceNo}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563EB; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
          .amount { font-size: 24px; font-weight: bold; color: #2563EB; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          .items { background: white; padding: 15px; border-radius: 4px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Invoice</h1>
          </div>
          <div class="content">
            <p>Dear ${data.customerName},</p>
            <p>Please find your invoice details below:</p>
            <p><strong>Invoice Number:</strong> ${data.invoiceNo}</p>
            ${data.dueDate ? `<p><strong>Due Date:</strong> ${data.dueDate}</p>` : ''}
            <p><strong>Total Amount:</strong> <span class="amount">${data.amount}</span></p>
            ${data.items && data.items.length > 0 ? `
              <div class="items">
                <strong>Items:</strong>
                <ul>
                  ${data.items.map(item => `<li>${item}</li>`).join('')}
                </ul>
              </div>
            ` : ''}
            <p>Please ensure payment is made by the due date.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Calcest Payment System</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  subscriptionCreated: (data: { customerName: string; planName: string; amount: string; interval: string; nextBillingDate: string }) => ({
    subject: `Subscription Activated - ${data.planName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #7C3AED; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
          .plan { background: white; padding: 15px; border-radius: 4px; margin: 15px 0; border-left: 4px solid #7C3AED; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Subscription Activated</h1>
          </div>
          <div class="content">
            <p>Dear ${data.customerName},</p>
            <p>Your subscription has been successfully activated!</p>
            <div class="plan">
              <p><strong>Plan:</strong> ${data.planName}</p>
              <p><strong>Amount:</strong> ${data.amount} / ${data.interval}</p>
              <p><strong>Next Billing Date:</strong> ${data.nextBillingDate}</p>
            </div>
            <p>You now have access to all the features included in your plan.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Calcest Payment System</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  subscriptionCanceled: (data: { customerName: string; planName: string; endDate: string }) => ({
    subject: `Subscription Canceled - ${data.planName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #DC2626; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Subscription Canceled</h1>
          </div>
          <div class="content">
            <p>Dear ${data.customerName},</p>
            <p>Your subscription to <strong>${data.planName}</strong> has been canceled.</p>
            <p>You will continue to have access until: <strong>${data.endDate}</strong></p>
            <p>We're sorry to see you go. If you change your mind, you can always resubscribe.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Calcest Payment System</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),
};

// Send email function
export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<boolean> {
  if (!isEmailEnabled()) {
    logger.warn('Email service is not configured. Skipping email send.');
    return false;
  }

  try {
    // Using fetch to send via SMTP relay or email API
    // For production, you should use nodemailer or an email service like SendGrid, Mailgun, etc.
    // This is a placeholder implementation

    logger.info(`Email would be sent to: ${to}, subject: ${subject}`);

    // TODO: Implement actual email sending
    // Example with nodemailer:
    // const transporter = nodemailer.createTransport({
    //   host: emailConfig.host,
    //   port: emailConfig.port,
    //   secure: emailConfig.port === 465,
    //   auth: {
    //     user: emailConfig.user,
    //     pass: emailConfig.password,
    //   },
    // });
    //
    // await transporter.sendMail({
    //   from: emailConfig.from,
    //   to,
    //   subject,
    //   html,
    // });

    return true;
  } catch (error) {
    logger.error('Failed to send email', error);
    return false;
  }
}

// Convenience functions for common emails
export async function sendPaymentSuccessEmail(
  email: string,
  data: { customerName: string; amount: string; orderNo: string; productName?: string }
): Promise<boolean> {
  const template = templates.paymentSuccess(data);
  return sendEmail(email, template.subject, template.html);
}

export async function sendRefundProcessedEmail(
  email: string,
  data: { customerName: string; amount: string; refundNo: string; orderNo: string; reason?: string }
): Promise<boolean> {
  const template = templates.refundProcessed(data);
  return sendEmail(email, template.subject, template.html);
}

export async function sendInvoiceEmail(
  email: string,
  data: { customerName: string; amount: string; invoiceNo: string; dueDate?: string; items?: string[] }
): Promise<boolean> {
  const template = templates.invoiceCreated(data);
  return sendEmail(email, template.subject, template.html);
}

export async function sendSubscriptionCreatedEmail(
  email: string,
  data: { customerName: string; planName: string; amount: string; interval: string; nextBillingDate: string }
): Promise<boolean> {
  const template = templates.subscriptionCreated(data);
  return sendEmail(email, template.subject, template.html);
}

export async function sendSubscriptionCanceledEmail(
  email: string,
  data: { customerName: string; planName: string; endDate: string }
): Promise<boolean> {
  const template = templates.subscriptionCanceled(data);
  return sendEmail(email, template.subject, template.html);
}
