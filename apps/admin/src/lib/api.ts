const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7002';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<ApiResponse<T>> {
    const token = this.getToken();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Request failed');
    }

    return data;
  }

  async get<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>('GET', path);
  }

  async post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>('POST', path, body);
  }

  async patch<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>('PATCH', path, body);
  }

  async delete<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>('DELETE', path);
  }
}

export const api = new ApiClient(API_URL);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; user: AdminUser }>('/admin/auth/login', {
      email,
      password,
    }),

  me: () => api.get<AdminUser>('/admin/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/admin/auth/change-password', { currentPassword, newPassword }),
};

// Dashboard API
export const dashboardApi = {
  overview: () =>
    api.get<DashboardOverview>('/admin/dashboard/overview'),

  revenueChart: (period: 'week' | 'month' | 'year') =>
    api.get<ChartData[]>(`/admin/dashboard/revenue-chart?period=${period}`),

  projects: () =>
    api.get<Project[]>('/admin/dashboard/projects'),

  customers: (page: number = 1, limit: number = 20) =>
    api.get<Customer[]>(`/admin/dashboard/customers?page=${page}&limit=${limit}`),

  orders: (page: number = 1, limit: number = 20, status?: string) =>
    api.get<Order[]>(
      `/admin/dashboard/orders?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`
    ),
};

// Refunds API
export const refundsApi = {
  list: (page: number = 1, limit: number = 20, status?: string) =>
    api.get<Refund[]>(
      `/admin/refunds?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`
    ),

  get: (id: string) =>
    api.get<Refund>(`/admin/refunds/${id}`),

  process: (id: string) =>
    api.post<Refund>(`/admin/refunds/${id}/process`),

  reject: (id: string, reason?: string) =>
    api.post<Refund>(`/admin/refunds/${id}/reject`, { reason }),

  create: (orderId: string, amount: number, reason?: string) =>
    api.post<Refund>('/admin/refunds', { orderId, amount, reason }),
};

// Settings API
export const settingsApi = {
  getStripe: () =>
    api.get<StripeSettings>('/admin/settings/stripe'),

  updateStripe: (settings: StripeSettingsInput) =>
    api.post<{ message: string }>('/admin/settings/stripe', settings),

  testStripe: () =>
    api.post<StripeTestResult>('/admin/settings/stripe/test'),
};

// Projects API
export const projectsApi = {
  list: (page: number = 1, limit: number = 20) =>
    api.get<ProjectDetail[]>(`/admin/projects?page=${page}&limit=${limit}`),

  get: (id: string) =>
    api.get<ProjectDetail>(`/admin/projects/${id}`),

  create: (data: CreateProjectInput) =>
    api.post<ProjectDetail>('/admin/projects', data),

  update: (id: string, data: UpdateProjectInput) =>
    api.patch<ProjectDetail>(`/admin/projects/${id}`, data),

  delete: (id: string) =>
    api.delete(`/admin/projects/${id}`),

  regenerateKeys: (id: string) =>
    api.post<{ apiKey: string; secretKey: string }>(`/admin/projects/${id}/regenerate-keys`),
};

// Products API
export const productsApi = {
  list: (page: number = 1, limit: number = 20, projectId?: string) =>
    api.get<Product[]>(
      `/admin/products?page=${page}&limit=${limit}${projectId ? `&projectId=${projectId}` : ''}`
    ),

  get: (id: string) =>
    api.get<Product>(`/admin/products/${id}`),

  create: (data: CreateProductInput) =>
    api.post<Product>('/admin/products', data),

  update: (id: string, data: UpdateProductInput) =>
    api.patch<Product>(`/admin/products/${id}`, data),

  delete: (id: string) =>
    api.delete(`/admin/products/${id}`),

  byProject: (projectId: string) =>
    api.get<Product[]>(`/admin/products/by-project/${projectId}`),
};

// Types
export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'VIEWER';
  lastLoginAt: string | null;
}

export interface DashboardOverview {
  stats: {
    totalCustomers: number;
    totalOrders: number;
    todayOrders: number;
    monthlyRevenue: number;
    yearlyRevenue: number;
    activeSubscriptions: number;
    pendingRefunds: number;
  };
  recentOrders: {
    id: string;
    orderNo: string;
    amount: number;
    currency: string;
    status: string;
    customerEmail: string;
    projectName: string;
    createdAt: string;
  }[];
}

export interface ChartData {
  date: string;
  revenue: number;
}

export interface Project {
  id: string;
  name: string;
  apiKey: string;
  isActive: boolean;
  createdAt: string;
  customerCount: number;
  orderCount: number;
}

export interface Customer {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  createdAt: string;
  project: {
    name: string;
  };
}

export interface Order {
  id: string;
  orderNo: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  customer: Customer;
  project: {
    name: string;
  };
}

export interface Refund {
  id: string;
  refundNo: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: string;
  processedAt: string | null;
  createdAt: string;
  customer: Customer;
  order: Order;
  project: {
    name: string;
  };
}

export interface StripeSettings {
  secretKey: string;
  publishableKey: string;
  webhookSecret: string;
  isConfigured: boolean;
}

export interface StripeSettingsInput {
  secretKey: string;
  publishableKey: string;
  webhookSecret?: string;
}

export interface StripeTestResult {
  connected: boolean;
  balance: {
    available: { amount: number; currency: string }[];
    pending: { amount: number; currency: string }[];
  };
}

export interface ProjectDetail {
  id: string;
  name: string;
  apiKey: string;
  secretKey?: string;
  webhookUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  customerCount: number;
  orderCount: number;
  productCount?: number;
  subscriptionCount?: number;
}

export interface CreateProjectInput {
  name: string;
  webhookUrl?: string | null;
}

export interface UpdateProjectInput {
  name?: string;
  webhookUrl?: string | null;
  isActive?: boolean;
}

export interface Product {
  id: string;
  projectId: string;
  projectName?: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  type: 'ONE_TIME' | 'RECURRING';
  interval: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR' | null;
  stripeId?: string | null;
  stripePriceId?: string | null;
  isActive: boolean;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt?: string;
  orderCount?: number;
  subscriptionCount?: number;
}

export interface CreateProductInput {
  projectId: string;
  name: string;
  description?: string | null;
  price: number;
  currency?: string;
  type: 'ONE_TIME' | 'RECURRING';
  interval?: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR' | null;
  metadata?: Record<string, unknown> | null;
}

export interface UpdateProductInput {
  name?: string;
  description?: string | null;
  price?: number;
  currency?: string;
  type?: 'ONE_TIME' | 'RECURRING';
  interval?: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR' | null;
  isActive?: boolean;
  metadata?: Record<string, unknown> | null;
}
