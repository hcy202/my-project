module.exports = {
  apps: [
    {
      name: 'claude-cluster-gateway',
      script: 'task-cli.js',
      args: 'gateway',
      cwd: __dirname,
      env: {
        MIMO_API_KEY: 'tp-cuwcqof18ndr5v8x65waw80shi5rtu29ws6rvq9t542pnoyy',
        DEEPSEEK_API_KEY: 'sk-3f361260d167445dad84105f1c6f67d4',
      },
      max_restarts: 10,
      restart_delay: 3000,
      autorestart: true,
      watch: false,
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: 'data/gateway-error.log',
      out_file: 'data/gateway-out.log',
      merge_logs: true,
    },
  ],
};
