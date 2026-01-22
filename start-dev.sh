#!/bin/bash

# 加载环境变量
export PATH="/root/.bun/bin:$PATH"
cd /Calcest

# 检查 .env 文件
if [ ! -f .env ]; then
    echo "错误: .env 文件不存在"
    exit 1
fi

# 加载环境变量
export $(cat .env | grep -v '^#' | xargs)

echo "🚀 启动 Calcest 开发环境..."
echo ""
echo "📊 项目信息："
echo "   名称: Calcest"
echo "   环境: development"
echo "   API 端口: ${API_PORT:-3000}"
echo "   管理后台端口: ${ADMIN_PORT:-3001}"
echo ""

# 启动 API 服务
echo "📡 启动 API 服务..."
cd apps/api
bun run src/index.ts &
API_PID=$!

echo ""
echo "✅ 开发环境已启动！"
echo ""
echo "📍 服务地址："
echo "   API 服务:     http://localhost:${API_PORT:-3000}"
echo "   健康检查:     http://localhost:${API_PORT:-3000}/health"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

# 等待信号
trap "kill $API_PID 2>/dev/null; exit" SIGINT SIGTERM

wait
