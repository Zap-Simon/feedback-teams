// PM2 production configuration for optimal performance
module.exports = {
  apps: [{
    name: 'feedback-app-prod',
    script: 'dist/index.js',
    instances: 1,
    exec_mode: 'cluster',
    
    // Memory optimization
    max_memory_restart: '150M',
    node_args: '--max-old-space-size=128',
    
    // Environment
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    
    // Logging
    log_file: './logs/combined.log',
    out_file: './logs/out.log',
    error_file: './logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Auto restart configurations
    autorestart: true,
    watch: false,
    max_restarts: 10,
    min_uptime: '10s',
    
    // Performance monitoring
    pmx: false,
    
    // Graceful shutdown
    kill_timeout: 3000,
    wait_ready: true,
    listen_timeout: 3000,
  }]
};