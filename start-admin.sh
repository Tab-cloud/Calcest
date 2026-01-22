#!/bin/bash

echo "🎨 启动管理后台..."

cd /Calcest/apps/admin

# 检查是否已经在运行
if lsof -i :7000 > /dev/null 2>&1; then
    echo "⚠️  端口 7000 已被占用"
    echo "正在停止旧进程..."
    pkill -f "next dev"
    sleep 2
fi

echo "📡 管理后台启动中..."
echo "   端口: 7000"
echo "   外网访问: http://47.79.252.246:7000"
echo "   环境: development"
echo ""

# 启动 Next.js 开发服务器
bun x next dev -- --hostname 0.0.0.0 --port 7000 &
NEXTJS_PID=$!

# 等待 Next.js 启动
echo "⏳ 等待 Next.js 启动..."
for i in {1..30}; do
    if curl -s http://localhost:7000 > /dev/null 2>&1; then
        echo "✅ 管理后台已启动！"
        echo "   本地访问: http://localhost:7000"
        echo "   外网访问: http://47.79.252.246:7000"
        echo ""
        echo "📝 登录信息:"
        echo "   邮箱: admin@calcest.com"
        echo "   密码: admin123"
        exit 0
    fi
    sleep 1
done

echo "❌ 启动失败"
exit 1
