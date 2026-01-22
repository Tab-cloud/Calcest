# Calcest 部署状态报告

## ✅ 服务运行状态

### API 服务
- **端口**: 6666
- **状态**: ✅ 运行正常
- **本地访问**: http://localhost:6666
- **外网访问**: http://47.79.252.246:6666
- **健康检查**: http://47.79.252.246:6666/health
- **防火墙**: ✅ 已开放

### 管理后台
- **端口**: 7000
- **状态**: ✅ 运行正常
- **本地访问**: http://localhost:7000
- **外网访问**: http://47.79.252.246:7000
- **登录页面**: http://47.79.252.246:7000/login
- **防火墙**: ✅ 已开放

## 🔐 登录凭证

### 管理员账号
- **邮箱**: admin@calcest.com
- **密码**: admin123
- **登录地址**: http://47.79.252.246:7000/login

### 测试项目 API Key
```
ck_test_demo_api_key_please_change_in_production
```

## 📡 服务端点

### 公共 API (需要 API Key 认证)
- `POST /customers` - 创建客户
- `POST /payments/create-intent` - 创建支付意图
- `POST /subscriptions` - 创建订阅
- `POST /invoices` - 创建发票
- `POST /refunds` - 创建退款
- `POST /webhooks` - Stripe Webhook 处理

### 管理 API (需要 JWT Token)
- `POST /admin/auth/login` - 管理员登录
- `GET /admin/dashboard/overview` - 仪表盘概览
- `GET /admin/orders` - 订单列表
- `GET /admin/customers` - 客户列表
- `GET /admin/refunds` - 退款列表
- `GET /admin/invoices` - 发票列表

## 🔧 防火墙配置

已开放的端口：
```
6666/tcp  ALLOW  Anywhere  (API 服务)
7000/tcp  ALLOW  Anywhere  (管理后台)
```

查看防火墙状态：
```bash
sudo ufw status
```

## 🚀 启动命令

### 启动 API 服务
```bash
cd /Calcest
bash start-api.sh
```

### 启动管理后台
```bash
cd /Calcest
bash start-admin.sh
```

### 停止所有服务
```bash
pkill -f "bun src/index.ts"
pkill -f "next dev"
```

## 📂 配置文件

### 环境变量 (.env)
```bash
API_PORT=6666
ADMIN_PORT=7000
APP_URL=http://47.79.252.246:6666
ADMIN_URL=http://47.79.252.246:7000
DATABASE_URL="postgresql://postgres:password@localhost:5432/calcest?schema=public"
```

### TypeScript 路径别名 (tsconfig.json)
已配置 `@/*` 映射到 `./src/*`，支持模块导入如：
```typescript
import api from '@/lib/api';
```

## 🛠️ 技术栈

### 后端 API
- **运行时**: Bun
- **框架**: Hono
- **数据库**: PostgreSQL + Prisma ORM
- **认证**: JWT (管理员), API Key (项目)

### 前端管理后台
- **框架**: Next.js 14 (App Router)
- **样式**: Tailwind CSS
- **HTTP 客户端**: Axios
- **端口**: 7000 (避免 Next.js 保留端口 6666-6669)

## 📂 项目结构
```
/Calcest
├── apps/
│   ├── api/          # 后端 API 服务
│   │   └── src/
│   │       ├── routes/      # API 路由
│   │       ├── services/    # 业务逻辑
│   │       ├── middleware/  # 中间件
│   │       └── utils/       # 工具函数
│   └── admin/        # 管理后台前端
│       └── src/
│           ├── app/         # Next.js 页面
│           ├── components/  # React 组件
│           └── lib/         # 工具库
├── prisma/
│   ├── schema.prisma        # 数据库模型
│   └── seed.ts              # 种子数据
├── start-api.sh             # API 启动脚本
├── start-admin.sh           # 管理后台启动脚本
└── .env                     # 环境变量
```

## ✅ 已实现功能

### 后端 API
- [x] 项目认证 (API Key)
- [x] 管理员认证 (JWT)
- [x] 客户管理
- [x] 支付处理
- [x] 订阅管理
- [x] 发票创建
- [x] 退款处理
- [x] Stripe Webhook 处理
- [x] 仪表盘统计

### 管理后台
- [x] 登录页面
- [x] 侧边栏导航
- [x] 仪表盘页面
- [x] 订单管理页面
- [ ] 客户管理页面 (待完成)
- [ ] 退款管理页面 (待完成)
- [ ] 发票管理页面 (待完成)

## 🗄️ 数据库模型
- Project (项目)
- Customer (客户)
- Product (产品)
- Order (订单)
- Subscription (订阅)
- Invoice (发票)
- Refund (退款)
- Transaction (交易)
- AdminUser (管理员)
- AuditLog (审计日志)
- ApiLog (API 日志)

## 🐛 故障排除

### 检查服务状态
```bash
# 检查 API 服务
curl http://localhost:6666/health

# 检查管理后台
curl -I http://localhost:7000

# 查看进程
ps aux | grep -E "(bun|next)"
```

### 查看端口监听
```bash
sudo netstat -tlnp | grep -E "6666|7000"
```

### 查看防火墙规则
```bash
sudo ufw status | grep -E "6666|7000"
```

### 重启服务
```bash
# 停止所有服务
pkill -f "bun src/index.ts"
pkill -f "next dev"

# 重新启动
cd /Calcest
bash start-api.sh
bash start-admin.sh
```

### 清理 Next.js 缓存（如果遇到模块错误）
```bash
cd /Calcest/apps/admin
rm -rf .next
bun x next dev -- --hostname 0.0.0.0 --port 7000
```

## 📝 重要说明

### 端口选择
- **API 使用 6666**: 正常运行
- **管理后台使用 7000**: 因为 Next.js 保留了 6666-6669 端口（用于 IRC 协议）

### 外网访问测试
```bash
# 测试 API
curl http://47.79.252.246:6666/health

# 测试管理后台登录页
curl http://47.79.252.246:7000/login
```

### 默认数据
数据库已包含：
- 1 个管理员用户 (admin@calcest.com)
- 1 个测试项目 (API Key: ck_test_demo_api_key_please_change_in_production)

## 🎯 下一步计划
1. 完善管理后台其他页面 (客户、退款、发票)
2. 添加实时数据更新 (WebSocket)
3. 实现数据导出功能
4. 添加图表和报表
5. 优化性能和安全性
6. 配置 Stripe 密钥和 Webhook
7. 添加邮件通知功能

---
**最后更新**: 2026-01-22
**状态**: ✅ 所有服务正常运行，外网访问已配置
**API**: http://47.79.252.246:6666
**管理后台**: http://47.79.252.246:7000
