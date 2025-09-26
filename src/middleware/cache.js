const cacheService = require('../services/cacheService');
const logger = require('../utils/logger');

/**
 * 缓存中间件
 * 检查请求是否有缓存，如果有则直接返回缓存内容
 */
async function cacheMiddleware(req, res, next) {
  try {
    // 生成缓存键
    const cacheKey = cacheService.generateCacheKey(req);
    
    // 检查是否应该使用缓存
    if (!cacheService.shouldCache(req, res)) {
      logger.debug(`🚫 Skipping cache for ${req.method} ${req.originalUrl}`);
      return next();
    }
    
    // 尝试从缓存获取数据
    const cachedData = await cacheService.get(cacheKey);
    
    if (cachedData) {
      // 设置响应头
      if (cachedData.headers) {
        Object.keys(cachedData.headers).forEach(key => {
          const lowerKey = key.toLowerCase();
          let headerValue = cachedData.headers[key];
          
          // 修改CSP头部以支持localhost访问和必要的资源加载
          if (lowerKey === 'content-security-policy') {
            const config = require('../config');
            const port = config.port;
            const sourceDomain = config.sourceDomain;
            
            // 创建一个更宽松的CSP策略来支持开发环境
            headerValue = `default-src 'self' localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `script-src 'self' 'unsafe-inline' 'unsafe-eval' localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `script-src-elem 'self' 'unsafe-inline' localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `style-src 'self' 'unsafe-inline' https: localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `img-src 'self' data: blob: localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `font-src 'self' data: https: localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `connect-src 'self' localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         `media-src 'self' localhost:${port} http://localhost:${port} https://localhost:${port} ${sourceDomain}; ` +
                         "object-src 'none'; " +
                         "base-uri 'self'; " +
                         "form-action 'self'; " +
                         "frame-ancestors 'self'; " +
                         "upgrade-insecure-requests";
          }
          
          res.set(key, headerValue);
        });
      }
      
      // 添加缓存相关头部
      res.set('X-Cache', 'HIT');
      res.set('X-Cache-Key', cacheKey.substring(0, 16));
      res.set('X-Cached-At', cachedData.cachedAt);
      
      // 设置状态码并返回数据
      res.status(cachedData.statusCode || 200);
      
      if (cachedData.contentType) {
        // 确保Content-Type包含charset
        let contentType = cachedData.contentType;
        if (!contentType.includes('charset')) {
          if (contentType.includes('text/html') || contentType.includes('text/plain')) {
            contentType = contentType + '; charset=utf-8';
          }
        }
        res.set('Content-Type', contentType);
      }
      
      logger.info(`✅ Cache hit for ${req.method} ${req.originalUrl}`);
      return res.send(cachedData.body);
    }
    
    // 缓存未命中，将cacheKey附加到请求对象以便后续使用
    req.cacheKey = cacheKey;
    logger.debug(`❌ Cache miss for ${req.method} ${req.originalUrl}`);
    
    next();
  } catch (error) {
    logger.error('Cache middleware error:', error);
    // 缓存错误不应该影响正常请求，继续执行
    next();
  }
}

module.exports = cacheMiddleware;
