const Redis = require('ioredis');
const NodeCache = require('node-cache');
const crypto = require('crypto');
const config = require('../config');
const logger = require('../utils/logger');

class CacheService {
  constructor() {
    // Redis客户端
    this.redis = new Redis(config.redis);
    
    // 内存缓存(用作L1缓存)
    this.memoryCache = new NodeCache({
      stdTTL: 300, // 5分钟默认TTL
      maxKeys: config.cache.memoryCacheSize,
      useClones: false // 提高性能
    });
    
    this.stats = {
      hits: 0,
      misses: 0,
      errors: 0,
      memoryHits: 0,
      redisHits: 0
    };
    
    this.setupRedisEvents();
  }
  
  setupRedisEvents() {
    this.redis.on('connect', () => {
      logger.info('✅ Redis connected successfully');
    });
    
    this.redis.on('error', (err) => {
      logger.error('❌ Redis connection error:', err);
      this.stats.errors++;
    });
    
    this.redis.on('reconnecting', () => {
      logger.warn('🔄 Redis reconnecting...');
    });
  }
  
  /**
   * 生成缓存键
   * @param {Object} req - Express请求对象
   * @returns {string} 缓存键
   */
  generateCacheKey(req) {
    const { method, originalUrl, headers } = req;
    
    // 构建缓存键的组成部分
    const keyComponents = {
      method,
      url: originalUrl,
      // 对于POST/PUT等请求，包含请求体
      body: req.body ? JSON.stringify(req.body) : '',
      // 包含影响响应的重要头部
      userAgent: headers['user-agent'] || '',
      acceptEncoding: headers['accept-encoding'] || '',
      acceptLanguage: headers['accept-language'] || ''
    };
    
    // 生成hash
    const keyString = JSON.stringify(keyComponents);
    return crypto.createHash('sha256').update(keyString).digest('hex');
  }
  
  /**
   * 获取TTL基于内容类型
   * @param {string} contentType - 内容类型
   * @param {string} url - 请求URL
   * @returns {number} TTL秒数
   */
  getTTL(contentType, url) {
    if (!contentType) return config.cache.defaultTTL;
    
    // 根据URL路径判断类型
    if (url.includes('/api/')) {
      return config.cache.ttlSettings.api;
    }
    
    // 根据内容类型判断
    if (contentType.includes('text/html')) {
      return config.cache.ttlSettings.html;
    } else if (contentType.includes('application/json')) {
      return config.cache.ttlSettings.api;
    } else if (contentType.includes('text/css')) {
      return config.cache.ttlSettings.css;
    } else if (contentType.includes('javascript')) {
      return config.cache.ttlSettings.js;
    } else if (contentType.includes('image/')) {
      return config.cache.ttlSettings.image;
    }
    
    return config.cache.defaultTTL;
  }
  
  /**
   * 从缓存获取数据
   * @param {string} key - 缓存键
   * @returns {Object|null} 缓存的数据
   */
  async get(key) {
    try {
      // 首先检查内存缓存
      const memoryResult = this.memoryCache.get(key);
      if (memoryResult) {
        this.stats.hits++;
        this.stats.memoryHits++;
        logger.debug(`💾 Memory cache hit for key: ${key.substring(0, 16)}...`);
        return memoryResult;
      }
      
      // 检查Redis缓存
      const redisResult = await this.redis.get(key);
      if (redisResult) {
        const data = this.deserializeCacheData(redisResult);
        
        // 将热数据放入内存缓存
        this.memoryCache.set(key, data, Math.min(data.ttl || 300, 300));
        
        this.stats.hits++;
        this.stats.redisHits++;
        logger.debug(`🔴 Redis cache hit for key: ${key.substring(0, 16)}...`);
        return data;
      }
      
      this.stats.misses++;
      logger.debug(`❌ Cache miss for key: ${key.substring(0, 16)}...`);
      return null;
    } catch (error) {
      logger.error('Cache get error:', error);
      this.stats.errors++;
      return null;
    }
  }
  
  /**
   * 设置缓存数据
   * @param {string} key - 缓存键
   * @param {Object} data - 要缓存的数据
   * @param {number} ttl - 生存时间(秒)
   */
  async set(key, data, ttl = config.cache.defaultTTL) {
    try {
      const cacheData = {
        ...data,
        cachedAt: new Date().toISOString(),
        ttl
      };
      
      // 设置Redis缓存 - 使用自定义序列化避免HTML转义
      const serializedData = this.serializeCacheData(cacheData);
      await this.redis.setex(key, ttl, serializedData);
      
      // 设置内存缓存(较短的TTL)
      const memoryTTL = Math.min(ttl, 300); // 最多5分钟
      this.memoryCache.set(key, cacheData, memoryTTL);
      
      logger.debug(`✅ Cached data for key: ${key.substring(0, 16)}... (TTL: ${ttl}s)`);
    } catch (error) {
      logger.error('Cache set error:', error);
      this.stats.errors++;
    }
  }
  
  /**
   * 自定义序列化缓存数据，避免HTML转义
   * @param {Object} data - 要序列化的数据
   * @returns {string} 序列化后的字符串
   */
  serializeCacheData(data) {
    // 对于包含HTML内容的数据，使用特殊处理
    if (data.body && typeof data.body === 'string' && data.body.includes('<')) {
      // 将body单独处理，避免JSON.stringify转义HTML
      const { body, ...rest } = data;
      return JSON.stringify(rest) + '|||BODY|||' + body;
    }
    return JSON.stringify(data);
  }
  
  /**
   * 反序列化缓存数据
   * @param {string} data - 序列化的数据
   * @returns {Object} 反序列化后的对象
   */
  deserializeCacheData(data) {
    if (data.includes('|||BODY|||')) {
      const [jsonPart, body] = data.split('|||BODY|||');
      const parsed = JSON.parse(jsonPart);
      parsed.body = body;
      return parsed;
    }
    return JSON.parse(data);
  }
  
  /**
   * 删除缓存
   * @param {string} key - 缓存键
   */
  async delete(key) {
    try {
      await this.redis.del(key);
      this.memoryCache.del(key);
      logger.debug(`🗑️ Deleted cache for key: ${key.substring(0, 16)}...`);
    } catch (error) {
      logger.error('Cache delete error:', error);
      this.stats.errors++;
    }
  }
  
  /**
   * 清空所有缓存
   */
  async flush() {
    try {
      await this.redis.flushdb();
      this.memoryCache.flushAll();
      logger.info('🧹 All cache cleared');
    } catch (error) {
      logger.error('Cache flush error:', error);
      this.stats.errors++;
    }
  }
  
  /**
   * 获取缓存统计信息
   * @returns {Object} 统计信息
   */
  getStats() {
    const hitRate = this.stats.hits + this.stats.misses > 0 
      ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2)
      : 0;
    
    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      memoryKeys: this.memoryCache.keys().length,
      memoryStats: this.memoryCache.getStats()
    };
  }
  
  /**
   * 检查是否应该缓存此请求
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @returns {boolean} 是否应该缓存
   */
  shouldCache(req, res) {
    // 只缓存GET请求和某些特定的POST请求
    if (!['GET', 'HEAD'].includes(req.method)) {
      return false;
    }
    
    // 不缓存包含认证信息的请求
    if (req.headers.authorization || req.headers.cookie) {
      return false;
    }
    
    // 不缓存错误响应
    if (res.statusCode >= 400) {
      return false;
    }
    
    // 不缓存某些路径
    const noCachePaths = ['/admin', '/user', '/login', '/logout'];
    if (noCachePaths.some(path => req.originalUrl.includes(path))) {
      return false;
    }
    
    return true;
  }
  
  /**
   * 关闭连接
   */
  async close() {
    try {
      await this.redis.quit();
      this.memoryCache.close();
      logger.info('📴 Cache service closed');
    } catch (error) {
      logger.error('Error closing cache service:', error);
    }
  }
}

module.exports = new CacheService();
