#!/bin/bash

# 开发环境启动脚本

set -e

echo "🚀 启动 Calcest 开发环境..."

# 检查环境变量文件
if [ ! -f .env ]; then
    echo "❌ 未找到 .env 文件"
    echo "   请先运行: bun run setup"
    exit 1
fi

# 检查数据库连接
echo "🔍 检查数据库连接..."
if ! bun run --filter ./apps/api prisma:db:push --skip-generate &> /dev/null; then
    echo "⚠️  数据库连接失败，请检查配置"
    echo "   确保 PostgreSQL 正在运行"
    echo "   检查 .env 中的 DATABASE_URL"
fi

# 启动服务
echo ""
echo "📡 启动 API 服务..."
bun run dev:api &
API_PID=$!

echo "🎨 启动管理后台..."
bun run dev:admin &
ADMIN_PID=$!

echo ""
echo "✅ 开发环境已启动！"
echo ""
echo "📍 服务地址："
echo "   API 服务:     http://localhost:3000"
echo "   管理后台:     http://localhost:3001"
echo "   健康检查:     http://localhost:3000/health"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo ""

# 等待信号
trap "kill $API_PID $ADMIN_PID 2>/dev/null; exit" SIGINT SIGTERM

wait
