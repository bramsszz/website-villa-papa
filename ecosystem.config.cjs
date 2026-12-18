// Konfigurasi PM2 untuk VPS / Hosting Node.js (jalankan: pm2 start ecosystem.config.cjs)
module.exports = {
  apps: [
    {
      name: "villa-talenta",
      script: "server.js",
      instances: 1,
      autorestart: true,
      max_memory_restart: "250M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOST: "127.0.0.1", // di belakang Nginx/Caddy reverse proxy di VPS yang sama
        TRUST_PROXY: "1",
        COOKIE_SECURE: "1",
      },
    },
  ],
};
