# Calcest 快速开始指南

## 🚀 快速开始

### 1. 环境要求

在开始之前，请确保已安装以下软件：

- **Bun** >= 1.0.0
  ```bash
  curl -fsSL https://bun.sh/install | bash
  ```

- **PostgreSQL** >= 14
  ```bash
  # Ubuntu/Debian
  sudo apt-get install postgresql

  # macOS
  brew install postgresql
  ```

- **Redis** >= 7
  ```bash
  # Ubuntu/Debian
  sudo apt-get install redis-server

  # macOS
  brew install redis
  ```

### 2. 安装依赖

```bash
# 使用 Bun 安装所有依赖
bun install
```

### 3. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件
nano .env
```

**必需配置项：**

```env
# 数据库
DATABASE_URL="postgresql://postgres:password@localhost:5432/calcest"

# Redis
REDIS_URL="redis://localhost:6379"

# Stripe（从 https://dashboard.stripe.com 获取）
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# JWT
JWT_SECRET=your-super-secret-key-at-least-32-characters-long
API_KEY_SALT=your-api-key-salt-16-chars
```

### 4. 初始化数据库

```bash
# 生成 Prisma Client
bun run prisma:generate

# 运行数据库迁移
bun run prisma:migrate

# (可选) 查看数据库
bun run prisma:studio
```

### 5. 启动开发服务器

```bash
# 同时启动 API 和管理后台
bun dev

# 或分别启动
bun run dev:api    # API 服务 - http://localhost:3000
bun run dev:admin  # 管理后台 - http://localhost:3001
```

### 6. 验证安装

访问以下地址验证服务是否正常运行：

- **健康检查**: http://localhost:3000/health
- **API 首页**: http://localhost:3000/
- **管理后台**: http://localhost:3001

## 📖 使用示例

### 创建项目并获取 API Key

```sql
-- 在数据库中创建测试项目
INSERT INTO projects (name, code, api_key, status)
VALUES ('测试项目', 'test_project', 'ck_test_api_key_here', 'ACTIVE');
```

### 使用 API 创建客户

```bash
curl -X POST http://localhost:3000/v1/customers \
  -H "X-API-Key: ck_test_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "name": "测试客户"
  }'
```

### 创建支付意图

```bash
curl -X POST http://localhost:3000/v1/payments/intents \
  -H "X-API-Key: ck_test_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "customer-uuid",
    "amount": 99.99,
    "currency": "usd"
  }'
```

## 🧪 运行测试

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

## 🔧 常用命令

```bash
# 开发
bun dev              # 启动所有服务
bun dev:api          # 仅启动 API
bun dev:admin        # 仅启动管理后台

# 构建
bun build            # 构建所有项目
bun build:api        # 构建 API
bun build:admin      # 构建管理后台

# 数据库
bun prisma:generate  # 生成 Prisma Client
bun prisma:migrate   # 运行迁移
bun prisma:studio    # 打开数据库管理界面

# 代码质量
bun lint             # 检查代码
bun format           # 格式化代码

# 生产
bun start            # 启动生产环境
```

## 🐛 故障排除

### 数据库连接失败

1. 检查 PostgreSQL 是否正在运行：
   ```bash
   sudo systemctl status postgresql
   ```

2. 检查数据库连接字符串是否正确

3. 确保数据库用户有足够的权限

### Redis 连接失败

1. 检查 Redis 是否正在运行：
   ```bash
   sudo systemctl status redis
   ```

2. 测试连接：
   ```bash
   redis-cli ping
   ```

### Stripe API 错误

1. 确保 Stripe 密钥正确
2. 检查是否使用的是测试密钥（`sk_test_`）
3. 验证 Webhook 签名密钥

### 端口已被占用

如果端口 3000 或 3001 已被占用，可以修改 `.env` 文件中的端口配置：

```env
API_PORT=3000
ADMIN_PORT=3001
```

## 📚 下一步

- 阅读 [DESIGN.md](./DESIGN.md) 了解系统设计
- 查看 [API 文档](./docs/api.md) 学习 API 使用
- 浏览 [管理后台](http://localhost:3001) 查看财务数据
- 配置 Stripe Webhook 以接收支付通知

## 🤝 获取帮助

- GitHub Issues: https://github.com/Tab-cloud/Calcest/issues
- 文档: [DESIGN.md](./DESIGN.md)
- API 文档: [docs/api.md](./docs/api.md)

---

祝您使用愉快！ 🎉
