#!/bin/bash

# 加载环境变量
export PATH="/root/.bun/bin:$PATH"
cd /Calcest

# 加载 .env 文件
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "错误: .env 文件不存在"
    exit 1
fi

echo "🗄️  初始化数据库..."
echo ""

cd apps/api

# 生成 Prisma Client
echo "📦 生成 Prisma Client..."
bun run prisma:generate
echo ""

# 运行迁移
echo "📝 运行数据库迁移..."
bun prisma migrate dev --name init
echo ""

echo "✅ 数据库初始化完成！"
echo ""
echo "下一步："
echo "  1. 创建测试数据（可选）"
echo "  2. 启动开发服务器: ./start-dev.sh"
echo ""
