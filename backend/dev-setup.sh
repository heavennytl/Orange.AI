#!/bin/bash

# Orange.ai 后端开发环境设置脚本
echo "🍊 设置 Orange.ai 后端开发环境..."

# 检查Docker是否运行
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker 未运行，请先启动 Docker"
    exit 1
fi

# 构建开发容器
echo "📦 构建开发容器..."
docker compose build backend

# 启动数据库和Redis
echo "🗄️ 启动数据库服务..."
docker compose up -d postgres redis

# 等待数据库启动
echo "⏳ 等待数据库启动..."
sleep 5

# 创建数据库表
echo "🏗️ 创建数据库表..."
docker compose run --rm backend python -c "
from app.database import create_tables
create_tables()
print('数据库表创建成功！')
"

# 启动开发服务器
echo "🚀 启动开发服务器..."
docker compose up backend

echo "✅ 开发环境设置完成！"
echo "📊 API 文档: http://localhost:8000/docs"
echo "🔍 健康检查: http://localhost:8000/health" 