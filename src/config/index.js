// 从命令行参数或环境变量获取目标站点配置
function getTargetSiteConfig() {
  // 支持从命令行参数获取目标站点
  const args = process.argv.slice(2);
  const targetArg = args.find(arg => arg.startsWith('--target='));
  const portArg = args.find(arg => arg.startsWith('--port='));
  
  let targetSite = process.env.TARGET_SITE || 'zeeklog.com';
  let port = process.env.PORT || 3000;
  
  // 命令行参数优先级更高
  if (targetArg) {
    targetSite = targetArg.split('=')[1];
  }
  if (portArg) {
    port = parseInt(portArg.split('=')[1]);
  }
  
  // 解析目标站点URL
  let protocol = 'https';
  let domain = targetSite;
  
  if (targetSite.startsWith('http://')) {
    protocol = 'http';
    domain = targetSite.replace('http://', '');
  } else if (targetSite.startsWith('https://')) {
    protocol = 'https';
    domain = targetSite.replace('https://', '');
  }
  
  // 移除尾部的斜杠
  domain = domain.replace(/\/$/, '');
  
  return { protocol, domain, port };
}

const siteConfig = getTargetSiteConfig();

module.exports = {
  // 服务器配置
  port: siteConfig.port,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // 源站配置 - 现在支持动态配置
  sourceDomain: siteConfig.domain,
  sourceProtocol: siteConfig.protocol,
  targetSite: `${siteConfig.protocol}://${siteConfig.domain}`,
  
  // Redis配置
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB) || 0,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    keepAlive: true
  },
  
  // 缓存配置
  cache: {
    defaultTTL: parseInt(process.env.DEFAULT_CACHE_TTL) || 3600, // 1小时
    maxCacheSize: parseInt(process.env.MAX_CACHE_SIZE) || 1000000, // 100万条记录
    memoryCacheSize: parseInt(process.env.MEMORY_CACHE_SIZE) || 500, // 内存缓存500条
    
    // 不同类型内容的TTL设置
    ttlSettings: {
      html: 1800,      // HTML页面30分钟
      api: 300,        // API接口5分钟
      static: 86400,   // 静态资源24小时
      image: 604800,   // 图片7天
      css: 86400,      // CSS 24小时
      js: 86400        // JS 24小时
    }
  },
  
  // 安全配置
  rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW) || 900000, // 15分钟
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX) || 1000,
  
  // 日志配置
  logLevel: process.env.LOG_LEVEL || 'info',
  
  // 代理配置
  proxy: {
    timeout: 30000, // 30秒超时
    maxRedirects: 5,
    headers: {
      'User-Agent': 'ZeeklogCacheServer/1.0'
    }
  }
};
