# Calcest 部署文档

## 🌐 生产环境访问地址

项目已成功部署至服务器 **47.79.252.246**，域名 **calcest.getaizest.com**，使用 **HTTPS** 加密访问：

### HTTPS 访问（推荐）
- **管理后台**: https://calcest.getaizest.com
- **API 服务**: https://calcest.getaizest.com/api
- **健康检查**: https://calcest.getaizest.com/health

### HTTP 自动重定向
- http://calcest.getaizest.com → 自动跳转到 HTTPS

### 端口直连（仅调试用）
- **管理后台**: http://47.79.252.246:7000
- **API 服务**: http://47.79.252.246:7002

## 📋 服务配置

### 端口配置
- API 服务: **7002** (绑定到 0.0.0.0)
- 管理后台: **7000** (绑定到 0.0.0.0)

### 网络配置
- 绑定地址: `0.0.0.0` (允许外网访问)
- 防火墙: UFW 已开放端口 7000 和 7002

## 🚀 快速部署指南

### 1. 更新代码
```bash
cd /Calcest
git pull origin main
```

### 2. 安装依赖
```bash
bun install
cd apps/api && bun install
cd ../admin && bun install
```

### 3. 数据库迁移
```bash
cd apps/api
bun prisma generate
bun prisma migrate deploy
```

### 4. 构建管理后台
```bash
cd apps/admin
bun run build
```

### 5. 启动服务

#### 启动 API 服务
```bash
cd /Calcest/apps/api
bun run start
```

#### 启动管理后台
```bash
cd /Calcest/apps/admin
HOSTNAME=0.0.0.0 PORT=7000 bun run start
```

## 🔧 配置文件

### 环境变量 (.env)
```bash
NODE_ENV=production
API_PORT=7002
ADMIN_PORT=7000
APP_URL=http://47.79.252.246:7002
ADMIN_URL=http://47.79.252.246:7000
NEXT_PUBLIC_API_URL=http://47.79.252.246:7002
CORS_ORIGINS=http://47.79.252.246:7000,http://47.79.252.246:7002
```

### API 配置 (apps/api/src/index.ts)
- 监听地址: `0.0.0.0`
- 监听端口: `7002`

### Admin 配置 (apps/admin/next.config.js)
- API URL: `http://47.79.252.246:7002`

## 🔒 安全配置

### 防火墙规则
```bash
# 查看防火墙状态
sudo ufw status

# 开放端口
sudo ufw allow 7002/tcp
sudo ufw allow 7000/tcp
sudo ufw reload
```

## 📊 服务状态检查

### 检查服务运行状态
```bash
# 检查端口监听
sudo netstat -tlnp | grep -E ':(7000|7002)'

# 测试 API 健康检查
curl http://47.79.252.246:7002/health

# 测试管理后台
curl -I http://47.79.252.246:7000
```

### 查看服务日志
```bash
# API 服务日志
# (后台运行，使用 pm2 或查看系统日志)

# Admin 服务日志
# (Next.js 输出到标准输出)
```

## 🛠️ 故障排查

### 服务无法访问
1. 检查服务是否正在运行:
   ```bash
   sudo netstat -tlnp | grep -E ':(7000|7002)'
   ```

2. 检查防火墙状态:
   ```bash
   sudo ufw status
   ```

3. 查看服务日志获取错误信息

### 端口被占用
```bash
# 查找占用端口的进程
lsof -ti:7000
lsof -ti:7002

# 终止进程
kill -9 <PID>
```

## 📝 默认账号

- **邮箱**: admin@calcest.com
- **密码**: admin123 (首次登录后请修改)

## 🔄 更新部署

当需要更新代码时:

1. 拉取最新代码
2. 安装依赖（如有更新）
3. 运行数据库迁移
4. 重新构建管理后台
5. 重启服务

```bash
# 一键更新脚本
cd /Calcest
git pull origin main
bun install
cd apps/api && bun install && bun prisma migrate deploy
cd ../admin && bun install && bun run build
# 然后重启服务
```

## 📞 技术支持

如遇到问题，请检查:
1. 服务器防火墙配置
2. 服务日志输出
3. 环境变量配置
4. 数据库连接状态

---

**部署日期**: 2026-01-24
**服务器**: 47.79.252.246
**状态**: ✅ 运行正常
