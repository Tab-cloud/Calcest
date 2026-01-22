# Calcest 财务管理平台 - 设计文档

## 1. 项目概述

Calcest 是一个集中式的财务管理平台，作为中间层对接 Stripe，为多个项目提供统一的支付、开票、退款等财务服务。

## 2. 技术栈设计

### 2.1 后端技术栈
- **运行时**: Bun (JavaScript 运行时)
- **语言**: TypeScript
- **框架**: Hono (轻量级、高性能 Web 框架，与 Bun 完美配合)
- **数据库**: PostgreSQL (主数据) + Redis (缓存)
- **ORM**: Prisma
- **认证**: JWT + OAuth2 (管理员登录)
- **支付**: Stripe SDK
- **任务队列**: Bull (基于 Redis)
- **文档**: Swagger/OpenAPI
- **验证**: Zod

### 2.2 前端技术栈（管理后台）
- **运行时**: Bun
- **框架**: Next.js 14 (App Router)
- **UI 组件**: shadcn/ui + Tailwind CSS
- **状态管理**: Zustand
- **图表**: Recharts / Chart.js
- **表格**: TanStack Table
- **表单**: React Hook Form + Zod
- **HTTP 客户端**: fetch / axios
- **类型安全**: TypeScript

### 2.3 基础设施
- **包管理器**: Bun
- **容器化**: Docker + Docker Compose
- **反向代理**: Nginx
- **进程管理**: Bun PM
- **日志**: pino (Bun 优化的日志库)
- **监控**: Sentry (错误追踪)

## 3. 系统架构

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  项目 A     │     │  项目 B     │     │  项目 C     │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                   ┌───────▼───────┐
                   │   Calcest     │
                   │  API Gateway  │
                   └───────┬───────┘
                           │
       ┌───────────────────┼───────────────────┐
       │                   │                   │
┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐
│  支付服务   │    │  开票服务   │    │  退款服务   │
└──────┬──────┘    └──────┬──────┘    └──────┬──────┘
       │                  │                  │
       └──────────────────┼──────────────────┘
                          │
                  ┌───────▼───────┐
                  │    Stripe     │
                  │     API       │
                  └───────────────┘

┌─────────────────────────────────┐
│      管理后台 (Admin Dashboard)  │
│  - 财务报表                     │
│  - 订单管理                     │
│  - 退款处理                     │
│  - 开票管理                     │
└─────────────────────────────────┘
```

## 4. 数据库设计

### 4.1 核心表结构

#### projects（项目表）
```sql
- id: UUID (主键)
- name: VARCHAR(255) - 项目名称
- code: VARCHAR(50) UNIQUE - 项目代码（用于API识别）
- stripe_account_id: VARCHAR(255) - Stripe账户ID
- webhook_secret: VARCHAR(255) - Webhook签名密钥
- api_key: VARCHAR(255) - API密钥
- status: ENUM(active, inactive) - 状态
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### customers（客户表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- stripe_customer_id: VARCHAR(255) - Stripe客户ID
- email: VARCHAR(255)
- name: VARCHAR(255)
- metadata: JSONB - 元数据
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### products（产品表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- stripe_product_id: VARCHAR(255) - Stripe产品ID
- stripe_price_id: VARCHAR(255) - Stripe价格ID
- name: VARCHAR(255)
- description: TEXT
- price: DECIMAL(10,2)
- currency: VARCHAR(3) - 货币代码
- interval: ENUM(onetime, month, year) - 计费周期
- metadata: JSONB
- status: ENUM(active, inactive)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### orders（订单表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- customer_id: UUID (外键)
- stripe_payment_intent_id: VARCHAR(255) - Stripe支付意图ID
- order_number: VARCHAR(50) UNIQUE - 订单号
- amount: DECIMAL(10,2) - 金额
- currency: VARCHAR(3)
- status: ENUM(pending, paid, failed, cancelled)
- payment_method: VARCHAR(50)
- metadata: JSONB
- paid_at: TIMESTAMP
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### subscriptions（订阅表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- customer_id: UUID (外键)
- stripe_subscription_id: VARCHAR(255)
- stripe_price_id: VARCHAR(255)
- status: ENUM(active, past_due, cancelled, trialing)
- current_period_start: TIMESTAMP
- current_period_end: TIMESTAMP
- cancel_at_period_end: BOOLEAN
- metadata: JSONB
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### invoices（发票表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- customer_id: UUID (外键)
- order_id: UUID (外键，可选)
- stripe_invoice_id: VARCHAR(255)
- invoice_number: VARCHAR(50) UNIQUE
- amount: DECIMAL(10,2)
- tax: DECIMAL(10,2)
- total: DECIMAL(10,2)
- currency: VARCHAR(3)
- status: ENUM(draft, sent, paid, void)
- due_date: DATE
- paid_at: TIMESTAMP
- pdf_url: VARCHAR(500)
- metadata: JSONB
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### refunds（退款表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- order_id: UUID (外键)
- stripe_refund_id: VARCHAR(255)
- amount: DECIMAL(10,2)
- currency: VARCHAR(3)
- reason: VARCHAR(255)
- status: ENUM(pending, succeeded, failed)
- metadata: JSONB
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### transactions（交易记录表）
```sql
- id: UUID (主键)
- project_id: UUID (外键)
- type: ENUM(payment, refund, transfer)
- stripe_transaction_id: VARCHAR(255)
- amount: DECIMAL(10,2)
- currency: VARCHAR(3)
- status: VARCHAR(50)
- fee: DECIMAL(10,2) - 手续费
- net_amount: DECIMAL(10,2) - 净额
- metadata: JSONB
- created_at: TIMESTAMP
```

#### admin_users（管理员表）
```sql
- id: UUID (主键)
- email: VARCHAR(255) UNIQUE
- password_hash: VARCHAR(255)
- name: VARCHAR(255)
- role: ENUM(admin, accountant, viewer)
- status: ENUM(active, inactive)
- last_login_at: TIMESTAMP
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### audit_logs（审计日志表）
```sql
- id: UUID (主键)
- admin_user_id: UUID (外键)
- action: VARCHAR(100)
- entity_type: VARCHAR(50)
- entity_id: UUID
- changes: JSONB
- ip_address: VARCHAR(45)
- user_agent: TEXT
- created_at: TIMESTAMP
```

## 5. API 接口设计

### 5.1 公共 API（供其他项目调用）

#### 基础设置
- Base URL: `https://api.calcest.com/v1`
- 认证: API Key (Header: `X-API-Key`)

#### 客户管理
```typescript
// 创建客户
POST /customers
Body: {
  email: string,
  name?: string,
  metadata?: object
}
Response: { customer_id, stripe_customer_id }

// 获取客户信息
GET /customers/:id
Response: Customer object

// 更新客户
PUT /customers/:id
Body: { email?, name?, metadata? }

// 列出客户
GET /customers?project_id=xxx&page=1&limit=20
```

#### 支付接口
```typescript
// 创建支付意图
POST /payments/intents
Body: {
  customer_id: string,
  amount: number,
  currency: string,
  product_id?: string,
  metadata?: object
}
Response: {
  payment_intent_id,
  client_secret,
  amount,
  currency
}

// 确认支付
POST /payments/:intent_id/confirm
Response: { status, amount }

// 获取支付状态
GET /payments/:intent_id
Response: Payment object

// Webhook（接收Stripe通知）
POST /webhooks/stripe
```

#### 订阅管理
```typescript
// 创建订阅
POST /subscriptions
Body: {
  customer_id: string,
  price_id: string,
  quantity?: number
}
Response: { subscription_id, status }

// 取消订阅
POST /subscriptions/:id/cancel
Body: { cancel_at_period_end?: boolean }

// 更新订阅
PUT /subscriptions/:id
Body: { quantity?, price_id? }

// 列出订阅
GET /subscriptions?customer_id=xxx
```

#### 发票管理
```typescript
// 创建发票
POST /invoices
Body: {
  customer_id: string,
  items: Array<{product_id, quantity, description}>,
  due_date?: string
}
Response: { invoice_id, invoice_number, amount }

// 发送发票
POST /invoices/:id/send

// 获取发票PDF
GET /invoices/:id/pdf
Response: PDF file

// 列出发票
GET /invoices?customer_id=xxx
```

#### 退款管理
```typescript
// 创建退款
POST /refunds
Body: {
  payment_intent_id: string,
  amount?: number,
  reason?: string
}
Response: { refund_id, amount, status }

// 查询退款状态
GET /refunds/:id
```

### 5.2 管理 API（管理后台使用）

#### 认证
```typescript
// 管理员登录
POST /admin/auth/login
Body: { email, password }
Response: { token, user }

// 获取当前用户
GET /admin/auth/me
```

#### 仪表板
```typescript
// 概览统计
GET /admin/dashboard/overview
Response: {
  total_revenue: number,
  total_orders: number,
  total_customers: number,
  pending_refunds: number,
  revenue_trend: Array<{date, amount}>
}

// 项目维度统计
GET /admin/dashboard/project-stats
Response: Array<{project_name, revenue, orders}>
```

#### 订单管理
```typescript
// 列出订单
GET /admin/orders?page=1&limit=20&status=paid&project_id=xxx

// 查看订单详情
GET /admin/orders/:id

// 更新订单
PUT /admin/orders/:id
Body: { metadata?, status? }

// 导出订单
GET /admin/orders/export?format=csv&start_date=xxx&end_date=xxx
```

#### 退款处理
```typescript
// 待处理退款列表
GET /admin/refunds/pending

// 审批退款
POST /admin/refunds/:id/approve
Body: { notes? }

// 拒绝退款
POST /admin/refunds/:id/reject
Body: { reason }

// 退款历史
GET /admin/refunds/history
```

#### 发票管理
```typescript
// 发票列表
GET /admin/invoices

// 审核开票
POST /admin/invoices/:id/approve

// 生成发票PDF
POST /admin/invoices/:id/generate-pdf
```

## 6. 管理后台功能设计

### 6.1 页面结构

```
管理后台
├── 登录页 (/login)
├── 仪表板 (/dashboard)
│   ├── 概览页面
│   │   ├── 收入趋势图
│   │   ├── 关键指标卡片
│   │   └── 最近订单
│   └── 项目统计
│       └── 各项目收入对比
├── 订单管理 (/orders)
│   ├── 订单列表（筛选、搜索、分页）
│   ├── 订单详情
│   └── 订单导出
├── 客户管理 (/customers)
│   ├── 客户列表
│   ├── 客户详情
│   └── 客户订单历史
├── 订阅管理 (/subscriptions)
│   ├── 活跃订阅
│   ├── 订阅详情
│   └── 取消历史
├── 发票管理 (/invoices)
│   ├── 发票列表
│   ├── 发票预览
│   ├── 开票审核
│   └── 发票模板管理
├── 退款管理 (/refunds)
│   ├── 待处理退款
│   ├── 退款审批
│   └── 退款历史
├── 财务报表 (/reports)
│   ├── 收入报表
│   │   ├── 按日期
│   │   ├── 按项目
│   │   └── 按产品
│   ├── 退款报表
│   └── 对账单
├── 项目管理 (/projects)
│   ├── 项目列表
│   ├── 项目配置
│   └── API密钥管理
├── 系统设置 (/settings)
│   ├── 管理员管理
│   ├── 审计日志
│   └── 系统配置
```

### 6.2 UI 组件需求

#### 通用组件
- 数据表格（排序、筛选、分页）
- 日期范围选择器
- 金额格式化显示
- 状态徽章（订单状态、支付状态等）
- 导出按钮（CSV、Excel）
- 搜索框

#### 图表组件
- 折线图（收入趋势）
- 柱状图（项目对比）
- 饼图（支付方式分布）
- 面积图（累计收入）

## 7. Stripe 集成方案

### 7.1 Stripe 功能使用

#### 支付流程
```
1. 客户端请求创建支付意图 → Calcest API
2. Calcest 创建 Stripe PaymentIntent
3. 返回 client_secret 给客户端
4. 客户端使用 Stripe Elements 完成支付
5. Stripe 发送 Webhook → Calcest
6. Calcest 更新订单状态，发送通知
```

#### 订阅流程
```
1. 创建客户（可选）
2. 创建订阅（绑定价格和客户）
3. Stripe 定期扣款
4. Webhook 通知订阅状态变更
5. Calcest 更新订阅记录
```

#### 退款流程
```
1. 管理员在后台审批退款
2. Calcest 调用 Stripe Refund API
3. Stripe 处理退款
4. Webhook 通知退款结果
5. Calcest 更新退款状态
```

### 7.2 Webhook 事件处理

需要处理的 Stripe 事件：
- `payment_intent.succeeded` - 支付成功
- `payment_intent.payment_failed` - 支付失败
- `invoice.paid` - 发票支付成功
- `invoice.payment_failed` - 发票支付失败
- `customer.subscription.created` - 订阅创建
- `customer.subscription.updated` - 订阅更新
- `customer.subscription.deleted` - 订阅取消
- `charge.refund.updated` - 退款更新
- `charge.refunded` - 退款完成

### 7.3 安全措施

1. **API 密钥管理**
   - 使用环境变量存储 Stripe API keys
   - 区分测试环境和生产环境密钥

2. **Webhook 签名验证**
   - 验证所有 Webhook 请求的签名
   - 使用 Stripe 提供的签名验证库

3. **数据加密**
   - 敏感数据加密存储
   - 使用 HTTPS 传输

4. **幂等性处理**
   - 使用 idempotency key 防止重复操作
   - Webhook 事件去重

## 8. 安全设计

### 8.1 认证授权
- 公共 API：API Key 认证
- 管理 API：JWT Token + 角色权限
- 管理员：RBAC（基于角色的访问控制）

### 8.2 数据安全
- 数据库连接加密
- 密码使用 bcrypt 哈希
- 敏感字段加密存储
- API 限流（Rate Limiting）

### 8.3 审计日志
- 记录所有管理操作
- 记录敏感 API 调用
- 保留至少 90 天日志

## 9. 部署方案

### 9.1 环境区分
- 开发环境 (development)
- 测试环境 (staging)
- 生产环境 (production)

### 9.2 Docker 容器化
```yaml
services:
  # API 服务
  api:
    build: ./api
    ports: ["3000:3000"]
    environment:
      - DATABASE_URL
      - REDIS_URL
      - STRIPE_SECRET_KEY
      - JWT_SECRET

  # 管理后台
  admin:
    build: ./admin
    ports: ["3001:3000"]
    environment:
      - NEXT_PUBLIC_API_URL

  # PostgreSQL
  postgres:
    image: postgres:16
    volumes: ["postgres_data:/var/lib/postgresql/data"]

  # Redis
  redis:
    image: redis:7-alpine
    volumes: ["redis_data:/data"]

  # Nginx
  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
```

## 10. 开发计划

### Phase 1: 基础架构
- [x] 项目初始化
- [ ] 数据库设计和迁移
- [ ] 基础 API 框架搭建
- [ ] Stripe SDK 集成

### Phase 2: 核心 API
- [ ] 客户管理 API
- [ ] 支付接口 API
- [ ] 订阅管理 API
- [ ] Webhook 处理

### Phase 3: 管理 API
- [ ] 管理员认证
- [ ] 仪表板数据 API
- [ ] 订单管理 API
- [ ] 退款处理 API

### Phase 4: 管理后台
- [ ] 前端框架搭建
- [ ] 仪表板页面
- [ ] 订单管理页面
- [ ] 财务报表页面

### Phase 5: 高级功能
- [ ] 发票生成
- [ ] 自动对账
- [ ] 通知系统
- [ ] 数据导出

## 11. 监控和日志

### 11.1 应用监控
- API 响应时间
- 错误率统计
- Stripe 调用成功率
- 数据库查询性能

### 11.2 业务监控
- 每日交易量
- 收入统计
- 退款率
- 订单成功率

### 11.3 日志管理
- 结构化日志（JSON 格式）
- 日志分级（info, warn, error）
- 敏感信息脱敏
- 日志轮转和归档

## 12. 测试策略

### 12.1 单元测试
- 核心业务逻辑
- 工具函数
- 数据验证

### 12.2 集成测试
- API 接口测试
- 数据库操作测试
- Stripe API 集成测试（使用 Stripe 测试环境）

### 12.3 E2E 测试
- 关键用户流程
- 支付流程
- 退款流程
