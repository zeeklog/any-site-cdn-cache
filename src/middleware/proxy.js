const axios = require('axios');
const cacheService = require('../services/cacheService');
const config = require('../config');
const logger = require('../utils/logger');

/**
 * 代理中间件
 * 将请求转发到源服务器，并缓存响应
 */
async function proxyMiddleware(req, res) {
  try {
    // 构建目标URL
    const targetUrl = `${config.sourceProtocol}://${config.sourceDomain}${req.originalUrl}`;
    
    // 准备请求头
    const headers = { ...req.headers };
    
    // 删除可能导致问题的头部
    delete headers.host;
    delete headers['content-length'];
    delete headers.connection;
    delete headers['transfer-encoding'];
    delete headers['accept-encoding']; // 删除accept-encoding以获取未压缩内容
    
    // 添加自定义头部
    headers['User-Agent'] = config.proxy.headers['User-Agent'];
    headers['X-Forwarded-For'] = req.ip;
    headers['X-Real-IP'] = req.ip;
    
    // 根据请求的文件类型决定响应类型
    let responseType = 'text';
    let responseEncoding = 'utf8';
    
    // 对于二进制文件，使用arraybuffer
    const binaryExtensions = ['.woff', '.woff2', '.ttf', '.eot', '.otf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.pdf', '.zip', '.mp4', '.mp3'];
    const isBinaryFile = binaryExtensions.some(ext => req.originalUrl.toLowerCase().includes(ext));
    
    if (isBinaryFile) {
      responseType = 'arraybuffer';
      responseEncoding = undefined;
    }
    
    // 准备请求配置
    const requestConfig = {
      method: req.method,
      url: targetUrl,
      headers,
      timeout: config.proxy.timeout,
      maxRedirects: config.proxy.maxRedirects,
      validateStatus: () => true, // 接受所有状态码
      responseType,
      responseEncoding
    };
    
    // 对于POST/PUT等请求，添加请求体
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      requestConfig.data = req.body;
    }
    
    logger.info(`🌐 Proxying ${req.method} ${req.originalUrl} to ${targetUrl}`);
    
    // 发送请求到源服务器
    const response = await axios(requestConfig);
    
    // 获取响应数据 - 根据文件类型处理
    let responseData;
    if (isBinaryFile && response.data instanceof ArrayBuffer) {
      responseData = Buffer.from(response.data);
    } else {
      responseData = response.data;
    }
    
    const contentType = response.headers['content-type'] || '';
    const statusCode = response.status;
    
    // 设置响应头
    Object.keys(response.headers).forEach(key => {
      const lowerKey = key.toLowerCase();
      // 跳过某些头部 - 因为我们已经解压缩了内容，所以要移除content-encoding
      if (!['content-encoding', 'transfer-encoding', 'connection', 'content-length'].includes(lowerKey)) {
        let headerValue = response.headers[key];
        
        // 修改CSP头部以支持localhost访问和必要的资源加载
        if (lowerKey === 'content-security-policy') {
          logger.info('🔧 Modifying CSP header for localhost compatibility');
          const port = config.port;
          const sourceDomain = config.sourceDomain;
          const sourceProtocol = config.sourceProtocol;
          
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
      }
    });
    
    // 确保Content-Type包含charset
    if (contentType && !contentType.includes('charset')) {
      if (contentType.includes('text/html') || contentType.includes('text/plain')) {
        res.set('Content-Type', contentType + '; charset=utf-8');
      }
    }
    
    // 添加代理相关头部
    res.set('X-Cache', 'MISS');
    res.set('X-Proxy-Server', 'ZeeklogCacheServer/1.0');
    
    // 设置状态码
    res.status(statusCode);
    
    // 响应数据处理
    const bodyData = responseData;
    
    // 检查是否应该缓存此响应
    if (req.cacheKey && cacheService.shouldCache(req, res) && statusCode < 400) {
      try {
        // 准备缓存数据
        const cacheData = {
          body: bodyData,
          headers: response.headers,
          statusCode,
          contentType
        };
        
        // 获取TTL
        const ttl = cacheService.getTTL(contentType, req.originalUrl);
        
        // 缓存响应
        await cacheService.set(req.cacheKey, cacheData, ttl);
        
        logger.info(`💾 Cached response for ${req.method} ${req.originalUrl} (TTL: ${ttl}s)`);
      } catch (cacheError) {
        logger.error('Error caching response:', cacheError);
      }
    }
    
    // 发送响应
    res.send(bodyData);
    
  } catch (error) {
    logger.error(`❌ Proxy error for ${req.method} ${req.originalUrl}:`, error.message);
    
    // 处理不同类型的错误
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      res.status(502).json({
        error: 'Bad Gateway',
        message: 'Source server is unreachable'
      });
    } else if (error.code === 'ETIMEDOUT') {
      res.status(504).json({
        error: 'Gateway Timeout',
        message: 'Source server response timeout'
      });
    } else {
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'An error occurred while proxying the request'
      });
    }
  }
}

module.exports = proxyMiddleware;
