'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { projectsApi, productsApi, type ProjectDetail, type Product, type CreateProductInput } from '@/lib/api';
import { formatDate, formatCurrency } from '@/lib/utils';
import { Plus, Pencil, Trash2, ArrowLeft, Copy } from 'lucide-react';

export default function ProjectProductsPage() {
  const params = useParams();
  const projectId = params.projectId as string;

  const apiBaseUrl = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}/api/v1`
    : 'http://localhost:7002/v1';

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [formData, setFormData] = useState<CreateProductInput>({
    projectId: projectId,
    name: '',
    description: '',
    price: 0,
    currency: 'CNY',
    type: 'ONE_TIME',
    interval: null,
  });

  async function fetchData() {
    setLoading(true);
    try {
      const [projectRes, productsRes] = await Promise.all([
        projectsApi.get(projectId),
        productsApi.list(page, 20, projectId),
      ]);

      if (projectRes.success && projectRes.data) {
        setProject(projectRes.data);
      }

      if (productsRes.success && productsRes.data) {
        setProducts(productsRes.data);
        if (productsRes.pagination) {
          setTotalPages(productsRes.pagination.totalPages);
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [projectId, page]);

  const handleCreate = () => {
    setEditingProduct(null);
    setFormData({
      projectId: projectId,
      name: '',
      description: '',
      price: 0,
      currency: 'CNY',
      type: 'ONE_TIME',
      interval: null,
    });
    setShowModal(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      projectId: projectId,
      name: product.name,
      description: product.description || '',
      price: product.price,
      currency: product.currency,
      type: product.type,
      interval: product.interval,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          name: formData.name,
          description: formData.description || null,
          price: formData.price,
          currency: formData.currency,
          type: formData.type,
          interval: formData.type === 'RECURRING' ? formData.interval : null,
        });
      } else {
        await productsApi.create({
          ...formData,
          interval: formData.type === 'RECURRING' ? formData.interval : null,
        });
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to save product:', error);
      alert(error instanceof Error ? error.message : 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Are you sure you want to delete "${product.name}"?`)) {
      return;
    }
    try {
      await productsApi.delete(product.id);
      fetchData();
    } catch (error) {
      console.error('Failed to delete product:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete product');
    }
  };

  const handleToggleStatus = async (product: Product) => {
    try {
      await productsApi.update(product.id, { isActive: !product.isActive });
      fetchData();
    } catch (error) {
      console.error('Failed to update product:', error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const getIntervalLabel = (interval: string | null) => {
    switch (interval) {
      case 'DAY': return '/day';
      case 'WEEK': return '/week';
      case 'MONTH': return '/month';
      case 'YEAR': return '/year';
      default: return '';
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Project not found</p>
        <Link href="/dashboard/projects">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link href="/dashboard/projects">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Projects
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold">{project.name} - Products</h1>
          <p className="text-muted-foreground">Manage pricing plans and products for this project</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          New Price
        </Button>
      </div>

      {/* API Integration Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">API Integration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground">API Key (X-API-Key Header)</label>
              <div className="flex items-center gap-2 mt-1">
                <code className="text-sm bg-gray-100 px-3 py-2 rounded flex-1 overflow-hidden text-ellipsis">
                  {project.apiKey}
                </code>
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(project.apiKey)}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Base URL</label>
              <div className="flex items-center gap-2 mt-1">
                <code className="text-sm bg-gray-100 px-3 py-2 rounded flex-1">
                  {apiBaseUrl}
                </code>
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(apiBaseUrl)}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium mb-3">Available Endpoints</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono">GET</Badge>
                <code className="bg-gray-100 px-2 py-1 rounded">/v1/products</code>
                <span className="text-muted-foreground">- List all pricing plans</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono">GET</Badge>
                <code className="bg-gray-100 px-2 py-1 rounded">/v1/products/:id</code>
                <span className="text-muted-foreground">- Get pricing plan details</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono">POST</Badge>
                <code className="bg-gray-100 px-2 py-1 rounded">/v1/customers</code>
                <span className="text-muted-foreground">- Create customer</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono">POST</Badge>
                <code className="bg-gray-100 px-2 py-1 rounded">/v1/payments</code>
                <span className="text-muted-foreground">- Create one-time payment</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-mono">POST</Badge>
                <code className="bg-gray-100 px-2 py-1 rounded">/v1/subscriptions</code>
                <span className="text-muted-foreground">- Create subscription</span>
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium">Example: Create Subscription</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(`curl -X POST ${apiBaseUrl}/subscriptions \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${project.apiKey}" \\
  -d '{
    "customerId": "customer-uuid",
    "productId": "product-uuid"
  }'`)}
              >
                <Copy className="h-4 w-4 mr-1" />
                Copy
              </Button>
            </div>
            <pre className="bg-gray-900 text-green-400 p-4 rounded text-xs overflow-x-auto">
{`curl -X POST ${apiBaseUrl}/subscriptions \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${project.apiKey}" \\
  -d '{
    "customerId": "customer-uuid",
    "productId": "product-uuid"
  }'`}
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Products / Pricing Plans</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{product.name}</div>
                      {product.description && (
                        <div className="text-sm text-muted-foreground">{product.description}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold">
                      {formatCurrency(product.price, product.currency)}
                    </span>
                    {product.type === 'RECURRING' && (
                      <span className="text-muted-foreground">{getIntervalLabel(product.interval)}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={product.type === 'RECURRING' ? 'default' : 'secondary'}>
                      {product.type === 'RECURRING' ? 'Subscription' : 'One-time'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={product.isActive ? 'success' : 'secondary'}
                      className="cursor-pointer"
                      onClick={() => handleToggleStatus(product)}
                    >
                      {product.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Orders:</span> {product.orderCount || 0}
                      {product.type === 'RECURRING' && (
                        <>
                          <span className="mx-1">|</span>
                          <span className="text-muted-foreground">Subs:</span> {product.subscriptionCount || 0}
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{formatDate(product.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(product)}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(product)}
                        title="Delete"
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {products.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No products found. Create your first product to start accepting payments.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>{editingProduct ? 'Edit Product' : 'Create New Product'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Product Name *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Premium Plan"
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Access to all premium features"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Price *</label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Currency</label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.currency}
                      onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                    >
                      <option value="CNY">CNY</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="JPY">JPY</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Type *</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.type}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      type: e.target.value as 'ONE_TIME' | 'RECURRING',
                      interval: e.target.value === 'RECURRING' ? 'MONTH' : null,
                    }))}
                  >
                    <option value="ONE_TIME">One-time Payment</option>
                    <option value="RECURRING">Subscription</option>
                  </select>
                </div>

                {formData.type === 'RECURRING' && (
                  <div>
                    <label className="text-sm font-medium">Billing Interval *</label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.interval || 'MONTH'}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        interval: e.target.value as 'DAY' | 'WEEK' | 'MONTH' | 'YEAR',
                      }))}
                    >
                      <option value="DAY">Daily</option>
                      <option value="WEEK">Weekly</option>
                      <option value="MONTH">Monthly</option>
                      <option value="YEAR">Yearly</option>
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Saving...' : editingProduct ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
