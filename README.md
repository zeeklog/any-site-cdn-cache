# Universal CDN Cache Server

一个高性能的通用CDN缓存代理服务器，可为任意网站提供智能缓存代理服务，通过先进的缓存策略显著提升网站访问速度和用户体验。

## 🎯 功能特性

- **🌐 通用支持**: 支持为任意网站提供CDN缓存代理服务
- **⚡ 智能缓存**: 基于请求参数hash的智能缓存策略
- **🔄 双层缓存**: 内存+Redis双层缓存架构，最大化性能
- **🛡️ 高可用性**: 优雅降级，缓存失效时自动代理到源站
- **📊 性能监控**: 实时缓存命中率和性能统计
- **🔒 安全防护**: 集成限流、CORS、CSP策略修改等防护
- **🗜️ 压缩优化**: 自动Gzip压缩，减少传输带宽
- **📁 内容适配**: 支持HTML、CSS、JS、图片、字体等多种资源类型
- **🚀 命令行启动**: 支持通过命令行参数指定目标站点和端口
- **🔧 开发友好**: 完整的日志系统和调试信息
- **🐳 容器化部署**: 支持Docker快速部署

## 🚀 快速开始

### 方式一：直接启动（推荐）

```bash
# 使用默认配置（zeeklog.com，端口3000）
./start.sh

# 指定目标网站和端口
./start.sh --target=google.com --port=3000
./start.sh --target=github.com --port=3001
./start.sh --target=https://stackoverflow.com --port=3002

# 查看帮助
./start.sh --help
```

### 方式二：使用PM2进程管理（推荐生产环境）

```bash
# 安装依赖
npm install

# 使用PM2启动脚本（推荐）
./start-pm2.sh --target=example.com --port=3000

# 或使用npm scripts
npm run pm2:start         # 启动所有配置的PM2进程
npm run pm2:stop          # 停止所有PM2进程
npm run pm2:restart       # 重启所有PM2进程
npm run pm2:reload        # 重载所有PM2进程（零停机）
npm run pm2:logs          # 查看PM2日志
npm run pm2:monit         # 打开PM2监控界面
npm run pm2:status        # 查看PM2进程状态
```

### 方式三：使用npm scripts

```bash
# 安装依赖
npm install

# 启动服务（默认配置）
npm start

# 使用命令行参数
npm start -- --target=example.com --port=3000

# 预设的快捷命令
npm run cache:google      # Google缓存服务，端口3000
npm run cache:github      # GitHub缓存服务，端口3001
npm run cache:stackoverflow # StackOverflow缓存服务，端口3002
```

### 方式四：Docker部署

```bash
# 构建镜像
docker build -t universal-cdn-cache-server .

# 运行容器
docker run -d -p 3000:3000 \
  -e TARGET_SITE=example.com \
  -e PORT=3000 \
  universal-cdn-cache-server

# 使用Docker Compose
docker-compose up -d
```

## 🔧 命令行参数

| 参数 | 说明 | 示例 |
|------|------|------|
| `--target=<site>` | 指定目标网站 | `--target=google.com` |
| `--port=<port>` | 指定服务端口 | `--port=3000` |
| `--instances=<num>` | PM2实例数量 | `--instances=2` |
| `--env=<env>` | 环境模式 | `--env=production` |
| `-h, --help` | 显示帮助信息 | `--help` |

## 🚀 PM2 进程管理

### PM2 优势
- **自动重启**: 进程崩溃时自动重启
- **负载均衡**: 支持多实例负载均衡
- **零停机部署**: 支持零停机重载
- **监控面板**: 实时监控进程状态
- **日志管理**: 统一的日志管理
- **开机自启**: 系统重启后自动启动

### PM2 常用命令

```bash
# 启动服务
pm2 start ecosystem.config.js

# 启动特定应用
pm2 start ecosystem.config.js --only universal-cdn-cache-server

# 查看状态
pm2 status

# 查看日志
pm2 logs universal-cdn-cache-server
pm2 logs --lines 100

# 重启应用
pm2 restart universal-cdn-cache-server

# 重载应用（零停机）
pm2 reload universal-cdn-cache-server

# 停止应用
pm2 stop universal-cdn-cache-server

# 删除应用
pm2 delete universal-cdn-cache-server

# 监控面板
pm2 monit

# 保存当前进程列表
pm2 save

# 设置开机自启
pm2 startup

# 查看详细信息
pm2 show universal-cdn-cache-server
```

### PM2 配置文件说明

`ecosystem.config.js` 文件包含以下配置：

```javascript
{
  name: 'universal-cdn-cache-server',    // 应用名称
  script: 'src/app.js',                  // 启动脚本
  args: '--target=zeeklog.com --port=3000', // 启动参数
  instances: 1,                          // 实例数量
  exec_mode: 'fork',                     // 执行模式
  max_memory_restart: '1G',              // 内存限制
  env: {                                 // 环境变量
    NODE_ENV: 'development',
    TARGET_SITE: 'zeeklog.com',
    PORT: 3000
  },
  log_file: './logs/combined.log',       // 日志文件
  autorestart: true,                     // 自动重启
  max_restarts: 10,                      // 最大重启次数
  min_uptime: '10s'                      // 最小运行时间
}
```

## 💡 使用示例

### 为不同网站创建缓存代理

```bash
# 为Google创建缓存代理（端口3000）
node src/app.js --target=google.com --port=3000

# 为GitHub创建缓存代理（端口3001）  
node src/app.js --target=github.com --port=3001

# 为自定义网站创建缓存代理
node src/app.js --target=https://example.com --port=3002
```

### 访问缓存的网站

启动服务后，访问 `http://localhost:3000` 即可访问缓存的网站内容。

## 📊 监控与管理

### 健康检查
```bash
curl http://localhost:3000/health
```

### 缓存统计
```bash
curl http://localhost:3000/cache-stats
```

### 清空缓存
```bash
curl -X DELETE http://localhost:3000/cache
```

### 缓存预热
```bash
curl -X POST http://localhost:3000/cache-warmup \
  -H "Content-Type: application/json" \
  -d '{"urls": ["/", "/about", "/contact"]}'
```

## ⚙️ 配置说明

### 环境变量配置

创建 `.env` 文件（或使用环境变量）：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 目标站点配置（会被命令行参数覆盖）
TARGET_SITE=zeeklog.com

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# 缓存配置
CACHE_DEFAULT_TTL=1800
CACHE_MAX_SIZE=1000
CACHE_MEMORY_TTL=300

# 代理配置
PROXY_TIMEOUT=30000
PROXY_MAX_REDIRECTS=5

# 性能监控配置
MONITOR_ENABLED=true
MONITOR_INTERVAL=60000

# 安全配置
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=1000

# 日志配置
LOG_LEVEL=info
```

### 高级配置

```javascript
// src/config/index.js
module.exports = {
  // 缓存策略配置
  cache: {
    defaultTTL: 1800,        // 默认缓存时间（秒）
    maxSize: 1000,           // 最大缓存条目数
    memoryTTL: 300,          // 内存缓存时间（秒）
  },
  
  // 代理配置
  proxy: {
    timeout: 30000,          // 请求超时时间
    maxRedirects: 5,         // 最大重定向次数
  },
  
  // 安全配置
  security: {
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15分钟
      max: 1000                  // 最大请求数
    }
  }
};
```

## 🏗️ 架构设计

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   浏览器/客户端    │    │  CDN缓存服务器    │    │    目标网站      │
│                 │    │                 │    │                 │
│  localhost:3000 │◄──►│  Cache Layer    │◄──►│  example.com    │
│                 │    │  Memory + Redis │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │  性能监控系统     │
                       │  Metrics & Logs │
                       └─────────────────┘
```

### 缓存策略

1. **L1缓存（内存）**: 热点数据，TTL 5分钟
2. **L2缓存（Redis）**: 持久化缓存，TTL 30分钟
3. **缓存Key**: 基于 `method:url:headers` 的SHA256 hash
4. **智能失效**: 基于TTL和LRU策略

### 请求流程

```
请求 → 内存缓存检查 → Redis缓存检查 → 源站代理 → 缓存写入 → 响应
  ↓         ↓              ↓           ↓          ↓         ↓
命中返回   命中返回      未命中继续    获取内容   双写缓存   返回内容
```

## 🔧 开发指南

### 项目结构

```
├── src/
│   ├── app.js                 # 应用入口
│   ├── config/
│   │   └── index.js          # 配置管理
│   ├── middleware/
│   │   ├── cache.js          # 缓存中间件
│   │   ├── proxy.js          # 代理中间件
│   │   └── errorHandler.js   # 错误处理
│   ├── services/
│   │   └── cacheService.js   # 缓存服务
│   └── utils/
│       ├── logger.js         # 日志工具
│       └── performance.js    # 性能监控
├── scripts/
│   ├── deploy.sh            # 部署脚本
│   └── monitor.sh           # 监控脚本
├── logs/                    # 日志目录
├── start.sh                 # 快速启动脚本
├── start-pm2.sh            # PM2启动脚本
├── ecosystem.config.js     # PM2配置文件
├── Dockerfile               # Docker配置
├── docker-compose.yml       # Docker Compose配置
└── README.md               # 项目文档
```

### 本地开发

```bash
# 安装依赖
npm install

# 开发模式（自动重启）
npm run dev

# 使用PM2开发模式
./start-pm2.sh --target=localhost:8080 --port=3000 --env=development

# 代码检查
npm run lint

# 运行测试
npm test

# PM2开发命令
npm run pm2:start    # 启动PM2进程
npm run pm2:logs     # 查看日志
npm run pm2:monit    # 监控面板
npm run pm2:stop     # 停止进程
```

## 📈 性能优化

### 内存优化
- 针对32GB内存环境优化
- LRU缓存算法防止内存溢出
- 智能缓存失效策略

### 网络优化
- Gzip压缩减少传输大小
- HTTP/1.1 Keep-Alive连接复用
- 智能请求头处理

### 缓存优化
- 双层缓存架构
- 异步缓存写入
- 缓存预热机制

## 🛡️ 安全特性

- **CORS配置**: 支持跨域请求
- **CSP策略**: 自动修改Content-Security-Policy以支持代理
- **限流保护**: 防止恶意请求
- **安全头部**: 集成Helmet安全中间件
- **输入验证**: 严格的参数验证

## 🚨 故障排除

### 常见问题

1. **Redis连接失败**
   ```bash
   # 检查Redis是否运行
   redis-cli ping
   
   # 使用Docker启动Redis
   docker run -d --name redis -p 6379:6379 redis:7-alpine
   ```

2. **缓存未命中**
   ```bash
   # 检查缓存统计
   curl http://localhost:3000/cache-stats
   
   # 清空缓存重试
   curl -X DELETE http://localhost:3000/cache
   ```

3. **目标网站无法访问**
   ```bash
   # 检查网络连接
   curl -I https://target-website.com
   
   # 检查代理日志
   tail -f logs/app.log
   ```

### 日志级别

- `error`: 系统错误和异常
- `warn`: 警告信息
- `info`: 一般信息（默认）
- `debug`: 详细调试信息

## 📊 监控指标

- **缓存命中率**: 内存缓存 + Redis缓存命中率
- **响应时间**: 平均响应时间统计
- **请求量**: 总请求数和QPS
- **内存使用**: 进程内存使用情况
- **错误率**: 错误请求统计

## 🤝 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

本项目采用 MIT 许可证。详情请见 [LICENSE](LICENSE) 文件。

## 🙏 致谢

- [Express.js](https://expressjs.com/) - Web框架
- [Redis](https://redis.io/) - 缓存数据库
- [Axios](https://axios-http.com/) - HTTP客户端
- [Node.js](https://nodejs.org/) - 运行时环境

---

**Universal CDN Cache Server** - 让任意网站都能享受CDN加速的便利 🚀