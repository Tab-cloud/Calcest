# Calcest 财务管理平台

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Bun](https://img.shields.io/badge/Bun-CLI-FF8F59?logo=bun)](https://bun.sh)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)

> 集中式财务管理平台，作为 Stripe 中间层为多个项目提供统一的支付、开票、退款等服务。

## 📋 目录

- [项目简介](#项目简介)
- [核心功能](#核心功能)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [开发指南](#开发指南)
- [API 文档](#api-文档)
- [部署](#部署)
- [许可证](#许可证)

## 🚀 项目简介

Calcest 是一个财务管理中间件平台，旨在解决多个项目都需要接入 Stripe 的重复工作。通过 Calcest，您只需要在一个平台上集成 Stripe，其他所有项目都可以通过统一的 API 接入。

### 为什么选择 Calcest？

- **统一管理**：所有项目的财务数据集中管理，便于统计和分析
- **简化集成**：其他项目只需调用 API，无需直接对接 Stripe
- **完整功能**：支持支付、订阅、开票、退款等完整的财务流程
- **可视化管理**：提供强大的管理后台，财务数据一目了然

## ✨ 核心功能

### 💳 支付处理
- 创建和管理支付意图
- 支持多种支付方式
- 实时支付状态更新
- Webhook 事件处理

### 📋 订阅管理
- 创建和管理订阅计划
- 自动续费处理
- 订阅生命周期管理
- 试用期支持

### 📄 发票管理
- 自动生成发票
- 发票模板自定义
- PDF 发票导出
- 开票审核流程

### 💰 退款处理
- 退款申请管理
- 退款审批流程
- 自动/手动退款
- 退款记录追踪

### 📊 财务报表
- 收入趋势分析
- 订单交易明细
- 项目维度统计
- 对账单生成

### 🔐 安全保障
- API Key 认证
- JWT Token 管理
- 角色权限控制（RBAC）
- 完整的审计日志

## 🛠 技术栈

### 后端技术
- **运行时**: [Bun](https://bun.sh) - 快速的 JavaScript 运行时
- **框架**: [Hono](https://hono.dev) - 轻量级、高性能 Web 框架
- **数据库**: PostgreSQL + Prisma ORM
- **缓存**: Redis
- **支付**: Stripe SDK
- **验证**: Zod
- **文档**: OpenAPI/Swagger

### 前端技术（管理后台）
- **运行时**: [Bun](https://bun.sh)
- **框架**: [Next.js 14](https://nextjs.org) (App Router)
- **UI**: [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS
- **状态**: Zustand
- **图表**: Recharts
- **表单**: React Hook Form + Zod

## 📁 项目结构

```
Calcest/
├── apps/
│   ├── api/          # 后端 API 服务 (Hono + Bun)
│   └── admin/        # 管理后台 (Next.js + Bun)
├── packages/         # 共享包（Monorepo）
├── docs/            # 项目文档
├── .env.example     # 环境变量示例
├── DESIGN.md        # 详细设计文档
└── README.md        # 项目说明
```

详细的项目结构说明请参考 [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)

## 🚀 快速开始

### 环境要求

- [Bun](https://bun.sh) >= 1.0.0
- PostgreSQL >= 14
- Redis >= 7
- Node >= 18 (如果使用 npm/yarn)

### 1. 克隆仓库

```bash
git clone https://github.com/Tab-cloud/Calcest.git
cd Calcest
```

### 2. 安装依赖

```bash
bun install
```

### 3. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入必要的配置：

```env
# 数据库
DATABASE_URL="postgresql://postgres:password@localhost:5432/calcest"

# Redis
REDIS_URL="redis://localhost:6379"

# Stripe（从 https://dashboard.stripe.com 获取）
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# JWT
JWT_SECRET=your-super-secret-key
```

### 4. 初始化数据库

```bash
# 生成 Prisma Client
bun prisma generate

# 运行数据库迁移
bun prisma migrate dev

# (可选) 填充种子数据
bun prisma db seed
```

### 5. 启动开发服务器

```bash
# 同时启动 API 和管理后台
bun dev

# 或者分别启动
bun run dev:api      # 启动 API 服务 (端口 7002)
bun run dev:admin    # 启动管理后台 (端口 7000)
```

### 6. 访问应用

- **API 文档**: http://localhost:7002/docs
- **管理后台**: http://localhost:7000
- **健康检查**: http://localhost:7002/health

默认管理员账号：
- 邮箱: `admin@calcest.com`
- 密码: `admin123` (首次登录后请修改)

## 💻 开发指南

### 代码规范

项目使用 ESLint 和 Prettier 进行代码格式化：

```bash
# 检查代码
bun run lint

# 自动修复
bun run lint:fix

# 格式化代码
bun run format
```

### 数据库操作

```bash
# 创建新的迁移
bun prisma migrate dev --name add_new_field

# 重置数据库
bun prisma migrate reset

# 打开 Prisma Studio（数据库可视化管理）
bun prisma studio
```

### 运行测试

```bash
# 单元测试
bun test:unit

# 集成测试
bun test:integration

# E2E 测试
bun test:e2e

# 覆盖率报告
bun test:coverage
```

### API 开发

1. 在 `apps/api/src/routes/` 中添加路由
2. 在 `apps/api/src/services/` 中实现业务逻辑
3. 在 `apps/api/src/validators/` 中定义验证模式
4. 自动生成 OpenAPI 文档

### 管理后台开发

1. 在 `apps/admin/src/app/` 中添加页面
2. 在 `apps/admin/src/components/` 中创建组件
3. 使用 shadcn/ui 组件库
4. 遵循 Next.js App Router 约定

## 📚 API 文档

### 公共 API

#### 创建支付意图

```typescript
POST /v1/payments/intents
Headers: {
  "X-API-Key": "your-project-api-key"
}
Body: {
  "customer_id": "string",
  "amount": 1000,
  "currency": "usd"
}
```

#### 创建订阅

```typescript
POST /v1/subscriptions
Headers: {
  "X-API-Key": "your-project-api-key"
}
Body: {
  "customer_id": "string",
  "price_id": "string",
  "quantity": 1
}
```

更多 API 详情请参考 [API 文档](./docs/api.md)

### 管理 API

管理后台 API 需要使用 JWT Token 认证：

```typescript
POST /admin/auth/login
Body: {
  "email": "admin@calcest.com",
  "password": "password"
}
```

返回 JWT Token，后续请求在 Header 中携带：
```
Authorization: Bearer <token>
```

## 🏗 项目架构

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
                  └───────────────┘
```

详细的设计文档请参考 [DESIGN.md](./DESIGN.md)

## 🚀 部署

### 生产环境配置

1. **设置环境变量**
   ```bash
   export NODE_ENV=production
   export DATABASE_URL="postgresql://..."
   export STRIPE_SECRET_KEY="sk_live_..."
   ```

2. **构建应用**
   ```bash
   bun build
   ```

3. **运行服务**
   ```bash
   # API 服务
   bun run start:api
   
   # 管理后台
   bun run start:admin
   ```

### 使用 PM2 进行进程管理

```bash
# 安装 PM2
bun global add pm2

# 启动服务
pm2 start ecosystem.config.cjs

# 查看状态
pm2 status

# 查看日志
pm2 logs
```

### 反向代理配置（Nginx）

```nginx
server {
    listen 80;
    server_name api.calcest.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    server_name admin.calcest.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### SSL 证书配置

推荐使用 Let's Encrypt 免费证书：

```bash
# 安装 certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d api.calcest.com -d admin.calcest.com
```

## 🔐 安全建议

1. **密钥管理**
   - 不要将 `.env` 文件提交到版本控制
   - 使用强随机密钥作为 `JWT_SECRET`
   - 定期轮换 API Key

2. **Stripe 安全**
   - 测试环境使用 `sk_test_` 开头的密钥
   - 生产环境使用 `sk_live_` 开头的密钥
   - 验证所有 Webhook 请求的签名

3. **数据库安全**
   - 使用强密码
   - 限制数据库访问 IP
   - 定期备份数据

4. **API 安全**
   - 启用 HTTPS
   - 实施 API 限流
   - 记录所有 API 调用日志

## 📈 监控和日志

### 日志

日志文件位于 `logs/` 目录：

- `api.log` - API 服务日志
- `error.log` - 错误日志
- `access.log` - 访问日志

### 监控

推荐使用以下工具进行监控：

- **应用性能监控**: Sentry, DataDog
- **数据库监控**: Prisma Pulse
- **服务器监控**: Prometheus + Grafana

## 🤝 贡献

欢迎贡献代码！请遵循以下步骤：

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📝 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 联系方式

- 项目主页: [https://github.com/Tab-cloud/Calcest](https://github.com/Tab-cloud/Calcest)
- 问题反馈: [GitHub Issues](https://github.com/Tab-cloud/Calcest/issues)

## 🙏 致谢

- [Stripe](https://stripe.com) - 强大的支付平台
- [Hono](https://hono.dev) - 优秀的 Web 框架
- [Prisma](https://www.prisma.io) - 现代化的 ORM
- [Next.js](https://nextjs.org) - 强大的 React 框架
- [shadcn/ui](https://ui.shadcn.com) - 精美的 UI 组件库

---

Made with ❤️ by [Tab-cloud](https://github.com/Tab-cloud)
