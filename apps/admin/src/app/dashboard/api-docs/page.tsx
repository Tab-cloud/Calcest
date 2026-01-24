'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type TabType = 'overview' | 'customers' | 'payments' | 'subscriptions' | 'invoices' | 'refunds' | 'webhooks';

const tabs: { id: TabType; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'customers', label: 'Customers' },
  { id: 'payments', label: 'Payments' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'webhooks', label: 'Webhooks' },
];

function CodeBlock({ children, language = 'json' }: { children: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
        <code>{children}</code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 px-2 py-1 text-xs bg-gray-700 text-gray-300 rounded opacity-0 group-hover:opacity-100 transition-opacity"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}

function Endpoint({ method, path, description }: { method: string; path: string; description: string }) {
  const methodColors: Record<string, string> = {
    GET: 'bg-green-500',
    POST: 'bg-blue-500',
    PUT: 'bg-yellow-500',
    PATCH: 'bg-orange-500',
    DELETE: 'bg-red-500',
  };

  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
      <span className={`${methodColors[method]} text-white text-xs font-bold px-2 py-1 rounded`}>
        {method}
      </span>
      <div>
        <code className="text-sm font-mono">{path}</code>
        <p className="text-sm text-muted-foreground mt-1">{description}</p>
      </div>
    </div>
  );
}

export default function ApiDocsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const baseUrl = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}/api`
    : 'http://localhost:7002';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">API Documentation</h1>
        <p className="text-muted-foreground">Integrate Calcest payment services into your application</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-4">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Getting Started</CardTitle>
              <CardDescription>Learn how to authenticate and make your first API call</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Base URL</h3>
                <CodeBlock>{`${baseUrl}/v1`}</CodeBlock>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Authentication</h3>
                <p className="text-muted-foreground mb-3">
                  All API requests require authentication using an API key. Include your API key in the request header:
                </p>
                <CodeBlock>{`X-API-Key: your_api_key_here`}</CodeBlock>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Example Request</h3>
                <CodeBlock language="bash">{`curl -X GET "${baseUrl}/v1/customers" \\
  -H "X-API-Key: pk_your_api_key" \\
  -H "Content-Type: application/json"`}</CodeBlock>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Response Format</h3>
                <p className="text-muted-foreground mb-3">All responses are returned in JSON format:</p>
                <CodeBlock>{`{
  "success": true,
  "data": { ... },
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}`}</CodeBlock>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Error Response</h3>
                <CodeBlock>{`{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": { ... }
  }
}`}</CodeBlock>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Customers Tab */}
      {activeTab === 'customers' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Customers API</CardTitle>
              <CardDescription>Manage your customers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Endpoint method="GET" path="/v1/customers" description="List all customers" />
                <Endpoint method="POST" path="/v1/customers" description="Create a new customer" />
                <Endpoint method="GET" path="/v1/customers/:id" description="Get a customer by ID" />
                <Endpoint method="PATCH" path="/v1/customers/:id" description="Update a customer" />
                <Endpoint method="DELETE" path="/v1/customers/:id" description="Delete a customer" />
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Create Customer</h3>
                <p className="text-muted-foreground mb-3">Request body:</p>
                <CodeBlock>{`{
  "email": "customer@example.com",
  "name": "John Doe",
  "phone": "+1234567890",
  "externalId": "your_internal_customer_id",
  "metadata": {
    "key": "value"
  }
}`}</CodeBlock>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Response</h3>
                <CodeBlock>{`{
  "success": true,
  "data": {
    "id": "cust_abc123",
    "email": "customer@example.com",
    "name": "John Doe",
    "phone": "+1234567890",
    "externalId": "your_internal_customer_id",
    "stripeId": "cus_xxx",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}`}</CodeBlock>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payments API</CardTitle>
              <CardDescription>Process payments and manage orders</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Endpoint method="POST" path="/v1/payments/create-intent" description="Create a payment intent" />
                <Endpoint method="POST" path="/v1/payments/confirm" description="Confirm a payment" />
                <Endpoint method="GET" path="/v1/payments/:id" description="Get payment details" />
                <Endpoint method="POST" path="/v1/payments/:id/cancel" description="Cancel a payment" />
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Create Payment Intent</h3>
                <p className="text-muted-foreground mb-3">Request body:</p>
                <CodeBlock>{`{
  "customerId": "cust_abc123",
  "amount": 9900,
  "currency": "USD",
  "description": "Premium subscription",
  "metadata": {
    "orderId": "order_123"
  }
}`}</CodeBlock>
                <p className="text-sm text-muted-foreground mt-2">
                  Note: Amount is in cents (9900 = $99.00)
                </p>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Response</h3>
                <CodeBlock>{`{
  "success": true,
  "data": {
    "id": "order_xyz789",
    "orderNo": "ORD-ABC123",
    "amount": 99.00,
    "currency": "USD",
    "status": "PENDING",
    "clientSecret": "pi_xxx_secret_xxx",
    "stripePaymentIntentId": "pi_xxx"
  }
}`}</CodeBlock>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Subscriptions Tab */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Subscriptions API</CardTitle>
              <CardDescription>Manage recurring billing subscriptions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Endpoint method="GET" path="/v1/subscriptions" description="List all subscriptions" />
                <Endpoint method="POST" path="/v1/subscriptions" description="Create a subscription" />
                <Endpoint method="GET" path="/v1/subscriptions/:id" description="Get subscription details" />
                <Endpoint method="PATCH" path="/v1/subscriptions/:id" description="Update a subscription" />
                <Endpoint method="POST" path="/v1/subscriptions/:id/cancel" description="Cancel a subscription" />
                <Endpoint method="POST" path="/v1/subscriptions/:id/pause" description="Pause a subscription" />
                <Endpoint method="POST" path="/v1/subscriptions/:id/resume" description="Resume a subscription" />
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Create Subscription</h3>
                <CodeBlock>{`{
  "customerId": "cust_abc123",
  "productId": "prod_xyz",
  "interval": "MONTH",
  "metadata": {
    "plan": "premium"
  }
}`}</CodeBlock>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Subscription Status</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {['ACTIVE', 'PAST_DUE', 'CANCELED', 'UNPAID', 'PAUSED'].map((status) => (
                    <div key={status} className="px-3 py-2 bg-gray-100 rounded text-sm font-mono">
                      {status}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoices API</CardTitle>
              <CardDescription>Generate and manage invoices</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Endpoint method="GET" path="/v1/invoices" description="List all invoices" />
                <Endpoint method="POST" path="/v1/invoices" description="Create an invoice" />
                <Endpoint method="GET" path="/v1/invoices/:id" description="Get invoice details" />
                <Endpoint method="POST" path="/v1/invoices/:id/send" description="Send invoice to customer" />
                <Endpoint method="POST" path="/v1/invoices/:id/void" description="Void an invoice" />
                <Endpoint method="POST" path="/v1/invoices/:id/finalize" description="Finalize a draft invoice" />
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Create Invoice</h3>
                <CodeBlock>{`{
  "customerId": "cust_abc123",
  "items": [
    {
      "description": "Consulting services",
      "amount": 15000,
      "quantity": 1
    }
  ],
  "dueDate": "2024-02-15",
  "currency": "USD"
}`}</CodeBlock>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Invoice Status</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {['DRAFT', 'OPEN', 'PAID', 'VOID', 'UNCOLLECTIBLE'].map((status) => (
                    <div key={status} className="px-3 py-2 bg-gray-100 rounded text-sm font-mono">
                      {status}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Refunds Tab */}
      {activeTab === 'refunds' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Refunds API</CardTitle>
              <CardDescription>Process refunds for payments</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Endpoint method="GET" path="/v1/refunds" description="List all refunds" />
                <Endpoint method="POST" path="/v1/refunds" description="Create a refund" />
                <Endpoint method="GET" path="/v1/refunds/:id" description="Get refund details" />
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Create Refund</h3>
                <CodeBlock>{`{
  "orderId": "order_xyz789",
  "amount": 5000,
  "reason": "Customer requested refund"
}`}</CodeBlock>
                <p className="text-sm text-muted-foreground mt-2">
                  Note: Amount is optional. If not provided, full refund will be processed.
                </p>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Refund Status</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {['PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELED'].map((status) => (
                    <div key={status} className="px-3 py-2 bg-gray-100 rounded text-sm font-mono">
                      {status}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Webhooks Tab */}
      {activeTab === 'webhooks' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Webhooks</CardTitle>
              <CardDescription>Receive real-time notifications for events</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Webhook Endpoint</h3>
                <p className="text-muted-foreground mb-3">
                  Configure your webhook URL in the Settings page to receive event notifications.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Event Types</h3>
                <div className="space-y-2">
                  {[
                    { event: 'payment.succeeded', desc: 'A payment was successfully processed' },
                    { event: 'payment.failed', desc: 'A payment attempt failed' },
                    { event: 'subscription.created', desc: 'A new subscription was created' },
                    { event: 'subscription.updated', desc: 'A subscription was updated' },
                    { event: 'subscription.canceled', desc: 'A subscription was canceled' },
                    { event: 'invoice.created', desc: 'A new invoice was created' },
                    { event: 'invoice.paid', desc: 'An invoice was paid' },
                    { event: 'refund.created', desc: 'A refund was initiated' },
                    { event: 'refund.succeeded', desc: 'A refund was successfully processed' },
                  ].map((item) => (
                    <div key={item.event} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <code className="text-sm font-mono bg-gray-200 px-2 py-1 rounded">{item.event}</code>
                      <span className="text-sm text-muted-foreground">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Webhook Payload</h3>
                <CodeBlock>{`{
  "id": "evt_abc123",
  "type": "payment.succeeded",
  "created": "2024-01-15T10:30:00Z",
  "data": {
    "object": {
      "id": "order_xyz789",
      "orderNo": "ORD-ABC123",
      "amount": 99.00,
      "currency": "USD",
      "status": "PAID",
      "customer": {
        "id": "cust_abc123",
        "email": "customer@example.com"
      }
    }
  }
}`}</CodeBlock>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Verifying Webhooks</h3>
                <p className="text-muted-foreground mb-3">
                  Verify the webhook signature using your webhook secret:
                </p>
                <CodeBlock language="javascript">{`const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}`}</CodeBlock>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Response</h3>
                <p className="text-muted-foreground mb-3">
                  Your endpoint should return a 200 status code to acknowledge receipt:
                </p>
                <CodeBlock>{`{
  "received": true
}`}</CodeBlock>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
