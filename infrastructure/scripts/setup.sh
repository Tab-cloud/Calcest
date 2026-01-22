#!/bin/bash

# Calcest 项目初始化脚本

set -e

echo "🚀 初始化 Calcest 项目..."

# 检查是否安装了 Bun
if ! command -v bun &> /dev/null; then
    echo "❌ 未检测到 Bun，请先安装 Bun"
    echo "   curl -fsSL https://bun.sh/install | bash"
    exit 1
fi

echo "✅ Bun 已安装"

# 检查是否安装了 PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "⚠️  未检测到 PostgreSQL，请确保已安装并运行"
    echo "   Ubuntu/Debian: sudo apt-get install postgresql"
    echo "   macOS: brew install postgresql"
fi

# 检查是否安装了 Redis
if ! command -v redis-cli &> /dev/null; then
    echo "⚠️  未检测到 Redis，请确保已安装并运行"
    echo "   Ubuntu/Debian: sudo apt-get install redis-server"
    echo "   macOS: brew install redis"
fi

echo ""
echo "📦 安装依赖..."
bun install

echo ""
echo "🔧 配置环境变量..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ 已创建 .env 文件，请编辑并填入正确的配置"
else
    echo "✅ .env 文件已存在"
fi

echo ""
echo "🗄️  生成 Prisma Client..."
cd apps/api
bun run prisma:generate

echo ""
echo "📊 准备数据库迁移..."
echo "请确保 PostgreSQL 正在运行，然后执行以下命令："
echo "  bun run prisma:migrate"

echo ""
echo "✨ 初始化完成！"
echo ""
echo "下一步："
echo "  1. 编辑 .env 文件，配置数据库和 Stripe 密钥"
echo "  2. 运行数据库迁移: bun run prisma:migrate"
echo "  3. 启动开发服务器: bun dev"
echo ""
