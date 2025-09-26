require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const cacheMiddleware = require('./middleware/cache');
const proxyMiddleware = require('./middleware/proxy');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./utils/logger');
const config = require('./config');
const performanceMonitor = require('./utils/performance');
const cacheService = require('./services/cacheService');

const app = express();

// 解析请求体
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.raw({ type: ['image/*', 'application/octet-stream'], limit: '50mb' }));

// 安全中间件
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 启用压缩
app.use(compression());

// CORS设置
app.use(cors({
  origin: true,
  credentials: true
}));

// 速率限制
const limiter = rateLimit({
  windowMs: config.rateLimitWindow,
  max: config.rateLimitMax,
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// 请求日志和性能监控
app.use((req, res, next) => {
  const startTime = Date.now();
  
  logger.info(`${req.method} ${req.url} - ${req.ip}`);
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    performanceMonitor.recordRequest(responseTime);
    
    if (res.statusCode >= 400) {
      performanceMonitor.recordError();
    }
  });
  
  next();
});

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 缓存状态端点
app.get('/cache-stats', async (req, res) => {
  try {
    const cacheStats = cacheService.getStats();
    const performanceStats = performanceMonitor.getStats();
    const healthStatus = performanceMonitor.getHealthStatus();
    
    res.json({
      cache: cacheStats,
      performance: performanceStats,
      health: healthStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error getting cache stats:', error);
    res.status(500).json({ error: 'Unable to retrieve cache statistics' });
  }
});

// 缓存管理端点
app.delete('/cache', async (req, res) => {
  try {
    await cacheService.flush();
    res.json({ message: 'Cache cleared successfully' });
  } catch (error) {
    logger.error('Error clearing cache:', error);
    res.status(500).json({ error: 'Unable to clear cache' });
  }
});

// 预热缓存端点
app.post('/cache/warmup', async (req, res) => {
  try {
    const { urls } = req.body;
    if (!urls || !Array.isArray(urls)) {
      return res.status(400).json({ error: 'URLs array is required' });
    }
    
    const results = [];
    for (const url of urls) {
      try {
        // 这里可以实现预热逻辑
        results.push({ url, status: 'warming' });
      } catch (error) {
        results.push({ url, status: 'error', error: error.message });
      }
    }
    
    res.json({ message: 'Cache warmup initiated', results });
  } catch (error) {
    logger.error('Error warming up cache:', error);
    res.status(500).json({ error: 'Unable to warm up cache' });
  }
});

// 主要的缓存代理中间件
app.use(cacheMiddleware);
app.use(proxyMiddleware);

// 错误处理
app.use(errorHandler);

// 启动服务器
const PORT = config.port;
app.listen(PORT, () => {
  logger.info(`🚀 Universal CDN Cache Server is running on port ${PORT}`);
  logger.info(`📊 Environment: ${config.nodeEnv}`);
  logger.info(`🎯 Target Site: ${config.targetSite}`);
  logger.info(`🌐 Cache Server URL: http://localhost:${PORT}`);
  logger.info(`📝 Usage: Access any path on localhost:${PORT} to cache from ${config.sourceDomain}`);
});

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;
