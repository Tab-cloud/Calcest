#!/bin/bash

export PATH="/root/.bun/bin:$PATH"
cd /Calcest

# 加载环境变量
set -a
source .env
set +a

echo "🚀 启动 Calcest API 服务..."
echo ""

cd apps/api

echo "📡 API 服务启动中..."
echo "   地址: http://localhost:${API_PORT:-3000}"
echo "   环境: ${NODE_ENV:-development}"
echo ""

bun run src/index.ts
