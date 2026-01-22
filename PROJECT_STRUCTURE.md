# Calcest 项目目录结构

```
Calcest/
├── README.md                      # 项目说明文档
├── DESIGN.md                      # 设计文档
├── .claude.md                     # Claude Code 助手上下文
├── .gitignore                     # Git 忽略文件
├── docker-compose.yml             # Docker 编排文件
│
├── apps/                          # 应用目录
│   ├── api/                       # 后端 API 服务
│   │   ├── package.json           # 依赖配置
│   │   ├── bun.lockb             # Bun 锁文件
│   │   ├── tsconfig.json         # TypeScript 配置
│   │   ├── src/
│   │   │   ├── index.ts          # 应用入口
│   │   │   ├── app.ts            # Hono 应用配置
│   │   │   ├── config/           # 配置文件
│   │   │   │   ├── database.ts   # 数据库配置
│   │   │   │   ├── redis.ts      # Redis 配置
│   │   │   │   ├── stripe.ts     # Stripe 配置
│   │   │   │   └── env.ts        # 环境变量验证
│   │   │   ├── routes/           # 路由定义
│   │   │   │   ├── index.ts      # 路由聚合
│   │   │   │   ├── public/       # 公共 API（供其他项目调用）
│   │   │   │   │   ├── customers.ts
│   │   │   │   │   ├── payments.ts
│   │   │   │   │   ├── subscriptions.ts
│   │   │   │   │   ├── invoices.ts
│   │   │   │   │   ├── refunds.ts
│   │   │   │   │   └── webhooks.ts
│   │   │   │   └── admin/        # 管理 API（管理后台使用）
│   │   │   │       ├── auth.ts
│   │   │   │       ├── dashboard.ts
│   │   │   │       ├── orders.ts
│   │   │   │       ├── customers.ts
│   │   │   │       ├── subscriptions.ts
│   │   │   │       ├── invoices.ts
│   │   │   │       ├── refunds.ts
│   │   │   │       ├── reports.ts
│   │   │   │       └── projects.ts
│   │   │   ├── services/         # 业务逻辑层
│   │   │   │   ├── customer.service.ts
│   │   │   │   ├── payment.service.ts
│   │   │   │   ├── subscription.service.ts
│   │   │   │   ├── invoice.service.ts
│   │   │   │   ├── refund.service.ts
│   │   │   │   ├── stripe.service.ts
│   │   │   │   └── webhook.service.ts
│   │   │   ├── controllers/      # 控制器（处理请求）
│   │   │   │   ├── customer.controller.ts
│   │   │   │   ├── payment.controller.ts
│   │   │   │   └── ...
│   │   │   ├── middleware/       # 中间件
│   │   │   │   ├── auth.ts       # API Key 认证
│   │   │   │   ├── admin-auth.ts # JWT 认证
│   │   │   │   ├── rbac.ts       # 角色权限控制
│   │   │   │   ├── validator.ts  # 请求验证
│   │   │   │   ├── rate-limit.ts # 限流
│   │   │   │   └── error.ts      # 错误处理
│   │   │   ├── validators/       # 请求验证模式
│   │   │   │   ├── customer.validator.ts
│   │   │   │   ├── payment.validator.ts
│   │   │   │   └── ...
│   │   │   ├── models/           # Prisma 模型（自动生成）
│   │   │   │   └── index.ts
│   │   │   ├── types/            # TypeScript 类型定义
│   │   │   │   ├── api.ts        # API 相关类型
│   │   │   │   ├── stripe.ts     # Stripe 相关类型
│   │   │   │   └── index.ts
│   │   │   ├── utils/            # 工具函数
│   │   │   │   ├── logger.ts     # 日志工具
│   │   │   │   ├── error.ts      # 错误处理
│   │   │   │   ├── crypto.ts     # 加密工具
│   │   │   │   ├── format.ts     # 格式化工具
│   │   │   │   └── pagination.ts # 分页工具
│   │   │   ├── jobs/             # 后台任务
│   │   │   │   ├── invoice-generation.job.ts
│   │   │   │   ├── reconciliation.job.ts
│   │   │   │   └── notification.job.ts
│   │   │   └── lib/              # 第三方库封装
│   │   │       ├── stripe.ts     # Stripe SDK
│   │   │       ├── email.ts      # 邮件发送
│   │   │       └── queue.ts      # 任务队列
│   │   ├── prisma/               # Prisma 配置
│   │   │   ├── schema.prisma     # 数据库模型定义
│   │   │   └── migrations/       # 数据库迁移文件
│   │   └── tests/                # 测试文件
│   │       ├── unit/             # 单元测试
│   │       ├── integration/      # 集成测试
│   │       └── e2e/              # E2E 测试
│   │
│   └── admin/                     # 管理后台（Next.js）
│       ├── package.json
│       ├── bun.lockb
│       ├── tsconfig.json
│       ├── next.config.js
│       ├── tailwind.config.js
│       ├── postcss.config.js
│       ├── src/
│       │   ├── app/              # App Router 页面
│       │   │   ├── (auth)/       # 认证路由组
│       │   │   │   └── login/
│       │   │   │       └── page.tsx
│       │   │   ├── (dashboard)/  # 主应用路由组
│       │   │   │   ├── layout.tsx
│       │   │   │   ├── page.tsx  # 仪表板首页
│       │   │   │   ├── orders/   # 订单管理
│       │   │   │   │   ├── page.tsx
│       │   │   │   │   └── [id]/page.tsx
│       │   │   │   ├── customers/ # 客户管理
│       │   │   │   ├── subscriptions/ # 订阅管理
│       │   │   │   ├── invoices/  # 发票管理
│       │   │   │   ├── refunds/   # 退款管理
│       │   │   │   ├── reports/   # 财务报表
│       │   │   │   └── projects/  # 项目管理
│       │   │   └── api/          # API Routes（BFF层）
│       │   │       └── ...
│       │   ├── components/       # React 组件
│       │   │   ├── ui/           # shadcn/ui 组件
│       │   │   │   ├── button.tsx
│       │   │   │   ├── input.tsx
│       │   │   │   ├── table.tsx
│       │   │   │   └── ...
│       │   │   ├── layout/       # 布局组件
│       │   │   │   ├── header.tsx
│       │   │   │   ├── sidebar.tsx
│       │   │   │   └── footer.tsx
│       │   │   ├── dashboard/    # 仪表板组件
│       │   │   │   ├── revenue-chart.tsx
│       │   │   │   ├── stats-cards.tsx
│       │   │   │   └── recent-orders.tsx
│       │   │   ├── orders/       # 订单相关组件
│       │   │   ├── customers/    # 客户相关组件
│       │   │   └── shared/       # 共享组件
│       │   │       ├── data-table.tsx
│       │   │       ├── date-range-picker.tsx
│       │   │       └── status-badge.tsx
│       │   ├── lib/              # 工具库
│       │   │   ├── api.ts        # API 客户端
│       │   │   ├── auth.ts       # 认证工具
│       │   │   ├── format.ts     # 格式化工具
│       │   │   └── utils.ts      # 通用工具
│       │   ├── hooks/            # React Hooks
│       │   │   ├── use-orders.ts
│       │   │   ├── use-customers.ts
│       │   │   └── use-stats.ts
│       │   ├── stores/           # Zustand 状态管理
│       │   │   ├── auth.store.ts
│       │   │   └── ui.store.ts
│       │   ├── types/            # TypeScript 类型
│       │   │   └── index.ts
│       │   └── styles/           # 样式文件
│       │       └── globals.css
│       └── public/               # 静态资源
│           ├── images/
│           └── favicon.ico
│
├── packages/                     # 共享包（Monorepo）
│   ├── shared/                   # 共享类型和工具
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── types/            # 共享类型定义
│   │       ├── constants/        # 常量
│   │       └── utils/            # 共享工具函数
│   └── config/                   # 共享配置
│       ├── package.json
│       └── eslint-config/
│
├── infrastructure/               # 基础设施配置
│   ├── nginx/
│   │   ├── nginx.conf            # Nginx 配置
│   │   └── ssl/                  # SSL 证书
│   ├── docker/
│   │   ├── api.Dockerfile        # API 服务 Dockerfile
│   │   ├── admin.Dockerfile      # 管理后台 Dockerfile
│   │   └── postgres.Dockerfile   # PostgreSQL Dockerfile
│   └── scripts/                  # 部署脚本
│       ├── setup.sh              # 初始化脚本
│       ├── deploy.sh             # 部署脚本
│       └── backup.sh             # 备份脚本
│
├── docs/                         # 项目文档
│   ├── api.md                    # API 文档
│   ├── deployment.md             # 部署文档
│   └── development.md            # 开发指南
│
└── .env.example                  # 环境变量示例
```

## 关键目录说明

### apps/api - 后端 API 服务
- 使用 **Bun** 作为运行时
- 使用 **Hono** 框架（与 Bun 完美配合，性能优秀）
- **Prisma** 作为 ORM
- 提供公共 API 和管理 API

### apps/admin - 管理后台
- 使用 **Bun** 运行 Next.js
- **App Router** 架构
- **shadcn/ui** 提供美观的 UI 组件
- TypeScript 类型安全

### packages - 共享代码
- Monorepo 架构，共享类型定义和工具函数
- 避免代码重复
- 统一代码风格

## 开发工作流

```bash
# 安装依赖
bun install

# 启动开发环境
bun dev

# 运行测试
bun test

# 构建生产版本
bun build

# 数据库迁移
bun prisma migrate dev

# 生成 Prisma Client
bun prisma generate
```

## 环境配置

需要配置的主要环境变量：
- `DATABASE_URL` - PostgreSQL 数据库连接
- `REDIS_URL` - Redis 连接
- `STRIPE_SECRET_KEY` - Stripe API 密钥
- `STRIPE_WEBHOOK_SECRET` - Webhook 签名密钥
- `JWT_SECRET` - JWT 签名密钥
- `API_KEY_SALT` - API Key 加密盐值
