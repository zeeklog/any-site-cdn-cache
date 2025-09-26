module.exports = {
  apps: [
    {
      name: 'universal-cdn-cache-server',
      script: 'src/app.js',
      args: '--target=zeeklog.com --port=3000',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        TARGET_SITE: 'zeeklog.com',
        PORT: 3000,
        REDIS_HOST: 'localhost',
        REDIS_PORT: 6379,
        LOG_LEVEL: 'info'
      },
      env_production: {
        NODE_ENV: 'production',
        TARGET_SITE: 'zeeklog.com',
        PORT: 3000,
        REDIS_HOST: 'localhost',
        REDIS_PORT: 6379,
        LOG_LEVEL: 'warn'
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
    },
    // 多站点配置示例
    {
      name: 'cdn-cache-google',
      script: 'src/app.js',
      args: '--target=google.com --port=3001',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        TARGET_SITE: 'google.com',
        PORT: 3001,
        REDIS_HOST: 'localhost',
        REDIS_PORT: 6379,
        LOG_LEVEL: 'info'
      },
      log_file: './logs/google-combined.log',
      out_file: './logs/google-out.log',
      error_file: './logs/google-error.log',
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
    },
    {
      name: 'cdn-cache-github',
      script: 'src/app.js',
      args: '--target=github.com --port=3002',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        TARGET_SITE: 'github.com',
        PORT: 3002,
        REDIS_HOST: 'localhost',
        REDIS_PORT: 6379,
        LOG_LEVEL: 'info'
      },
      log_file: './logs/github-combined.log',
      out_file: './logs/github-out.log',
      error_file: './logs/github-error.log',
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
    }
  ],

  deploy: {
    production: {
      user: 'deploy',
      host: ['your-server.com'],
      ref: 'origin/main',
      repo: 'git@github.com:your-username/universal-cdn-cache-server.git',
      path: '/var/www/universal-cdn-cache-server',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};
