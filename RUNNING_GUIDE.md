# 🎉 Calcest 项目启动成功！

## ✅ 服务运行状态

### 1. API 服务
- **地址**: http://localhost:6666
- **状态**: ✅ 正常运行
- **健康检查**: http://localhost:6666/health

### 2. 管理后台（Web 面板）
- **地址**: http://localhost:3001
- **状态**: ✅ 正常运行
- **登录页面**: http://localhost:3001/login

## 👤 登录信息

```
邮箱: admin@calcest.com
密码: admin123
角色: 管理员
```

## 🌐 Web 面板功能

### 已实现的页面

1. **登录页面** (`/login`)
   - 用户认证
   - JWT Token 管理
   - 自动跳转

2. **仪表板** (`/dashboard`)
   - 总收入统计
   - 订单数量
   - 客户数量
   - 待处理退款
   - 最近订单列表
   - 侧边栏导航

3. **订单管理** (`/dashboard/orders`)
   - 订单列表
   - 订单详情
   - 状态显示
   - 金额格式化

### 界面特点

- ✅ 现代化 UI 设计
- ✅ 响应式布局
- ✅ 侧边栏导航
- ✅ 统计卡片展示
- ✅ 数据表格
- ✅ 状态徽章
- ✅ 货币格式化
- ✅ 日期格式化

## 📱 访问 Web 面板

### 方式 1: 直接访问
```
http://your-server-ip:3001
或
http://localhost:3001
```

### 方式 2: 使用域名（如果已配置）
```
http://admin.yourdomain.com
```

## 🔧 快速命令

### 启动服务

```bash
# 启动 API 服务
/Calcest/start-api.sh

# 启动管理后台
/Calcest/start-admin.sh
```

### 停止服务

```bash
# 查找进程
ps aux | grep bun

# 停止进程
pkill -f "bun run"
```

### 重启服务

```bash
# 停止所有服务
pkill -f "bun run"

# 重新启动
/Calcest/start-api.sh &
/Calcest/start-admin.sh &
```

## 📊 API 测试

### 测试 API 健康检查
```bash
curl http://localhost:6666/health
```

### 测试管理员登录
```bash
curl -X POST http://localhost:6666/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@calcest.com","password":"admin123"}'
```

### 测试仪表板 API
```bash
# 先获取 token
TOKEN=$(curl -s -X POST http://localhost:6666/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@calcest.com","password":"admin123"}' \
  | python3 -c "import sys, json; print(json.load(sys.stdin)['data']['token'])")

# 使用 token 访问仪表板
curl http://localhost:6666/admin/dashboard/overview \
  -H "Authorization: Bearer $TOKEN"
```

## 🎨 Web 面板使用指南

### 1. 登录
1. 访问 http://localhost:3001/login
2. 输入邮箱: `admin@calcest.com`
3. 输入密码: `admin123`
4. 点击"登录"

### 2. 查看仪表板
- 登录后自动跳转到仪表板
- 查看4个统计卡片
- 查看最近订单列表
- 使用侧边栏导航

### 3. 管理订单
- 点击侧边栏"订单管理"
- 查看所有订单
- 查看订单状态和详情

### 4. 退出登录
- 点击右上角"退出登录"
- 自动清除 token 并跳转到登录页

## 📝 项目信息

- **项目名称**: Calcest
- **版本**: 1.0.0
- **技术栈**: Bun + Hono + Next.js 14
- **数据库**: PostgreSQL
- **端口**:
  - API: 6666
  - 管理后台: 3001

## 🔗 重要链接

- **API 文档**: 查看项目目录下的 `API_DEVELOPMENT_SUMMARY.md`
- **设计文档**: 查看 `DESIGN.md`
- **快速开始**: 查看 `QUICKSTART.md`

## ⚠️ 注意事项

1. **端口占用**
   - API 使用 6666 端口
   - 管理后台使用 3001 端口（Next.js 自动选择）

2. **生产环境部署**
   - 修改 `.env` 文件中的配置
   - 使用 HTTPS
   - 配置防火墙规则
   - 设置强密码

3. **数据安全**
   - 定期备份数据库
   - 更新管理员密码
   - 保护 API Key

## 🎓 下一步

1. **完善页面**
   - 客户管理页面
   - 退款管理页面
   - 财务报表页面

2. **功能增强**
   - 数据筛选和搜索
   - 导出功能
   - 实时数据更新

3. **优化性能**
   - 添加缓存
   - 优化查询
   - 压缩资源

---

**项目已成功启动！** 🎊

现在您可以通过浏览器访问管理后台了！

**Web 面板地址**: http://localhost:3001
