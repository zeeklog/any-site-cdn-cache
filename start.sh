#!/bin/bash

# Universal CDN Cache Server 快速启动脚本

echo "🚀 Universal CDN Cache Server - Quick Start"
echo "============================================="

# 检查环境
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the project root directory."
    exit 1
fi

# 解析命令行参数
TARGET_SITE="zeeklog.com"
PORT="3000"

while [[ $# -gt 0 ]]; do
  case $1 in
    --target=*)
      TARGET_SITE="${1#*=}"
      shift
      ;;
    --port=*)
      PORT="${1#*=}"
      shift
      ;;
    -h|--help)
      echo "Usage: $0 [--target=website.com] [--port=3000]"
      echo "Examples:"
      echo "  $0 --target=google.com --port=3000"
      echo "  $0 --target=github.com --port=3001"
      echo "  $0 --target=https://stackoverflow.com --port=3002"
      exit 0
      ;;
    *)
      echo "Unknown option $1"
      echo "Use --help for usage information"
      exit 1
      ;;
  esac
done

# 创建环境配置文件
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file from example..."
    cat > .env << EOF
# 服务器配置
PORT=${PORT}
NODE_ENV=development

# 目标站点配置 (会被命令行参数覆盖)
TARGET_SITE=${TARGET_SITE}

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# 缓存配置
DEFAULT_CACHE_TTL=3600
MAX_CACHE_SIZE=1000000
MEMORY_CACHE_SIZE=500

# 安全配置
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=1000

# 日志配置
LOG_LEVEL=info
EOF
    echo "✅ Created .env file"
fi

# 检查Node.js版本
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt "16" ]; then
    echo "⚠️  Warning: Node.js version should be 16+. Current version: $(node -v)"
fi

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# 检查Redis
echo "🔍 Checking Redis connection..."
if command -v redis-cli &> /dev/null; then
    if redis-cli ping > /dev/null 2>&1; then
        echo "✅ Redis is running"
    else
        echo "⚠️  Redis is not running. Starting Redis with Docker..."
        if command -v docker &> /dev/null; then
            docker run -d --name zeeklog-redis -p 6379:6379 redis:7-alpine
            sleep 3
            if redis-cli ping > /dev/null 2>&1; then
                echo "✅ Redis started successfully"
            else
                echo "❌ Failed to start Redis"
                exit 1
            fi
        else
            echo "❌ Redis is required. Please install Redis or Docker."
            echo "   With Docker: docker run -d --name redis -p 6379:6379 redis:7-alpine"
            echo "   Or install Redis locally"
            exit 1
        fi
    fi
else
    echo "⚠️  redis-cli not found. Assuming Redis is available at localhost:6379"
fi

# 创建日志目录
mkdir -p logs

echo ""
echo "🎯 Starting Universal CDN Cache Server..."
echo "   - Port: ${PORT}"
echo "   - Target Site: ${TARGET_SITE}"
echo "   - Redis: localhost:6379"
echo ""
echo "📊 Available endpoints:"
echo "   - Health: http://localhost:${PORT}/health"
echo "   - Stats:  http://localhost:${PORT}/cache-stats"
echo "   - Clear Cache: DELETE http://localhost:${PORT}/cache"
echo ""
echo "🌐 Access your cached site at: http://localhost:${PORT}"
echo "To stop the server: Ctrl+C"
echo ""

# 启动服务器
node src/app.js --target=${TARGET_SITE} --port=${PORT}
