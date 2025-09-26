#!/bin/bash

# ZeekLog Cache Server 部署脚本

set -e

echo "🚀 Starting ZeekLog Cache Server deployment..."

# 检查Docker是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# 创建必要的目录
mkdir -p logs
mkdir -p data/redis

# 检查环境文件
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Created .env file. Please review and update the configuration."
    else
        echo "❌ .env.example not found. Please create .env file manually."
        exit 1
    fi
fi

# 构建和启动服务
echo "📦 Building Docker images..."
docker-compose build

echo "🔄 Starting services..."
docker-compose up -d

# 等待服务启动
echo "⏳ Waiting for services to be ready..."
sleep 10

# 健康检查
echo "🔍 Checking service health..."
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ Cache server is running successfully!"
    echo "📊 You can check cache statistics at: http://localhost:3000/cache-stats"
    echo "🔍 Redis monitoring is available at: http://localhost:8081 (if monitoring profile is enabled)"
else
    echo "❌ Health check failed. Please check the logs:"
    docker-compose logs cache-server
    exit 1
fi

echo "🎉 Deployment completed successfully!"
echo ""
echo "Available endpoints:"
echo "  - Health check: http://localhost:3000/health"
echo "  - Cache stats: http://localhost:3000/cache-stats"
echo "  - Clear cache: DELETE http://localhost:3000/cache"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop services: docker-compose down"
