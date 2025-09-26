const os = require('os');
const logger = require('./logger');

class PerformanceMonitor {
  constructor() {
    this.startTime = Date.now();
    this.stats = {
      requests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      errors: 0,
      totalResponseTime: 0
    };
    
    // 每60秒输出一次性能统计
    setInterval(() => {
      this.logStats();
    }, 60000);
  }
  
  /**
   * 记录请求
   */
  recordRequest(responseTime) {
    this.stats.requests++;
    this.stats.totalResponseTime += responseTime;
  }
  
  /**
   * 记录缓存命中
   */
  recordCacheHit() {
    this.stats.cacheHits++;
  }
  
  /**
   * 记录缓存未命中
   */
  recordCacheMiss() {
    this.stats.cacheMisses++;
  }
  
  /**
   * 记录错误
   */
  recordError() {
    this.stats.errors++;
  }
  
  /**
   * 获取性能统计
   */
  getStats() {
    const uptime = Date.now() - this.startTime;
    const avgResponseTime = this.stats.requests > 0 
      ? (this.stats.totalResponseTime / this.stats.requests).toFixed(2)
      : 0;
    const cacheHitRate = this.stats.cacheHits + this.stats.cacheMisses > 0
      ? ((this.stats.cacheHits / (this.stats.cacheHits + this.stats.cacheMisses)) * 100).toFixed(2)
      : 0;
    
    return {
      uptime: Math.floor(uptime / 1000), // 秒
      requests: this.stats.requests,
      cacheHits: this.stats.cacheHits,
      cacheMisses: this.stats.cacheMisses,
      cacheHitRate: `${cacheHitRate}%`,
      errors: this.stats.errors,
      avgResponseTime: `${avgResponseTime}ms`,
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        external: Math.round(process.memoryUsage().external / 1024 / 1024),
        system: Math.round(os.totalmem() / 1024 / 1024),
        free: Math.round(os.freemem() / 1024 / 1024)
      },
      cpu: {
        usage: process.cpuUsage(),
        load: os.loadavg()
      }
    };
  }
  
  /**
   * 输出性能统计日志
   */
  logStats() {
    const stats = this.getStats();
    logger.info('📊 Performance Stats:', {
      uptime: `${stats.uptime}s`,
      requests: stats.requests,
      cacheHitRate: stats.cacheHitRate,
      avgResponseTime: stats.avgResponseTime,
      memoryUsed: `${stats.memory.used}MB`,
      memoryFree: `${stats.memory.free}MB`,
      errors: stats.errors
    });
  }
  
  /**
   * 获取系统健康状态
   */
  getHealthStatus() {
    const stats = this.getStats();
    const memoryUsagePercent = (stats.memory.used / stats.memory.total) * 100;
    const systemMemoryUsagePercent = ((stats.memory.system - stats.memory.free) / stats.memory.system) * 100;
    
    let status = 'healthy';
    const issues = [];
    
    // 检查内存使用率
    if (memoryUsagePercent > 80) {
      status = 'warning';
      issues.push('High memory usage');
    }
    
    if (systemMemoryUsagePercent > 90) {
      status = 'critical';
      issues.push('Critical system memory usage');
    }
    
    // 检查缓存命中率
    const hitRate = parseFloat(stats.cacheHitRate.replace('%', ''));
    if (hitRate < 50 && stats.requests > 100) {
      status = status === 'critical' ? 'critical' : 'warning';
      issues.push('Low cache hit rate');
    }
    
    // 检查错误率
    const errorRate = stats.requests > 0 ? (stats.errors / stats.requests) * 100 : 0;
    if (errorRate > 5) {
      status = 'critical';
      issues.push('High error rate');
    }
    
    return {
      status,
      issues,
      stats
    };
  }
  
  /**
   * 重置统计
   */
  reset() {
    this.stats = {
      requests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      errors: 0,
      totalResponseTime: 0
    };
    this.startTime = Date.now();
  }
}

module.exports = new PerformanceMonitor();
