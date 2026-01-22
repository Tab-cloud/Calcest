#!/bin/bash

export PATH="/root/.bun/bin:$PATH"
cd /Calcest

# 加载环境变量
set -a
source .env
set +a

echo "🌱 创建测试数据..."
echo ""

bun run create-admin.ts

echo ""
echo "✅ 测试数据创建完成！"
