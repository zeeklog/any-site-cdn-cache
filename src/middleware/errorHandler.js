const logger = require('../utils/logger');

/**
 * 全局错误处理中间件
 */
function errorHandler(err, req, res, next) {
  logger.error('Unhandled error:', err);
  
  // 如果响应已经发送，委托给默认的Express错误处理器
  if (res.headersSent) {
    return next(err);
  }
  
  // 设置错误响应
  let statusCode = 500;
  let message = 'Internal Server Error';
  
  // 根据错误类型设置不同的状态码和消息
  if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
    statusCode = 502;
    message = 'Bad Gateway - Source server unreachable';
  } else if (err.code === 'ETIMEDOUT') {
    statusCode = 504;
    message = 'Gateway Timeout';
  } else if (err.status) {
    statusCode = err.status;
    message = err.message;
  }
  
  res.status(statusCode).json({
    error: {
      message,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    }
  });
}

/**
 * 404处理中间件
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      message: 'Not Found',
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    }
  });
}

module.exports = errorHandler;
