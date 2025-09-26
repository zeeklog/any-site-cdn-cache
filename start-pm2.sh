#!/bin/bash

# Universal CDN Cache Server - PM2 启动脚本

echo "🚀 Universal CDN Cache Server - PM2 启动"
echo "=========================================="

# 检查环境
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the project root directory."
    exit 1
fi

# 解析命令行参数
TARGET_SITE="zeeklog.com"
PORT="3000"
INSTANCES="1"
ENV_MODE="development"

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
    --instances=*)
      INSTANCES="${1#*=}"
      shift
      ;;
    --env=*)
      ENV_MODE="${1#*=}"
      shift
      ;;
    -h|--help)
      echo "Usage: $0 [--target=website.com] [--port=3000] [--instances=1] [--env=development]"
      echo "Examples:"
      echo "  $0 --target=google.com --port=3000 --instances=2"
      echo "  $0 --target=github.com --port=3001 --env=production"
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

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# 检查 PM2 是否安装
if ! command -v pm2 &> /dev/null; then
    echo "📦 Installing PM2..."
    npm install -g pm2
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install PM2. Please install manually: npm install -g pm2"
        exit 1
    fi
fi

# 检查 Redis 是否运行
if ! redis-cli ping &> /dev/null; then
    echo "⚠️  Redis is not running. Starting Redis..."
    if command -v docker &> /dev/null; then
        docker run -d --name universal-cdn-redis -p 6379:6379 redis:7-alpine
        sleep 3
        if redis-cli ping &> /dev/null; then
            echo "✅ Redis started successfully with Docker"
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
else
    echo "✅ Redis is running"
fi

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# 创建日志目录
mkdir -p logs

# 停止现有的PM2进程
echo "🛑 Stopping existing PM2 processes..."
pm2 delete universal-cdn-cache-server 2>/dev/null || true

# 创建临时PM2配置
TEMP_CONFIG="temp-ecosystem.config.js"
cat > $TEMP_CONFIG << EOF
module.exports = {
  apps: [{
    name: 'universal-cdn-cache-server',
    script: 'src/app.js',
    args: '--target=${TARGET_SITE} --port=${PORT}',
    instances: ${INSTANCES},
    exec_mode: 'fork',
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: '${ENV_MODE}',
      TARGET_SITE: '${TARGET_SITE}',
      PORT: ${PORT},
      REDIS_HOST: 'localhost',
      REDIS_PORT: 6379,
      LOG_LEVEL: 'info'
    },
    log_file: './logs/combined.log',
    out_file: './logs/out.log',
    error_file: './logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    time: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s',
    restart_delay: 4000,
    kill_timeout: 5000,
    listen_timeout: 3000,
    shutdown_with_message: true
  }]
};
EOF

echo ""
echo "🎯 Starting Universal CDN Cache Server with PM2..."
echo "   - Target Site: ${TARGET_SITE}"
echo "   - Port: ${PORT}"
echo "   - Instances: ${INSTANCES}"
echo "   - Environment: ${ENV_MODE}"
echo "   - Redis: localhost:6379"
echo ""

# 启动PM2进程
pm2 start $TEMP_CONFIG

# 保存PM2配置
pm2 save

# 设置PM2开机自启
pm2 startup

# 清理临时文件
rm -f $TEMP_CONFIG

echo ""
echo "📊 PM2 Management Commands:"
echo "   - View status: pm2 status"
echo "   - View logs: pm2 logs universal-cdn-cache-server"
echo "   - Restart: pm2 restart universal-cdn-cache-server"
echo "   - Stop: pm2 stop universal-cdn-cache-server"
echo "   - Monitor: pm2 monit"
echo ""
echo "🌐 Access your cached site at: http://localhost:${PORT}"
echo "📊 Available endpoints:"
echo "   - Health: http://localhost:${PORT}/health"
echo "   - Stats:  http://localhost:${PORT}/cache-stats"
echo ""

# 显示PM2状态
pm2 status
