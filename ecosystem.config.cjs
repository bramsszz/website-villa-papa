// Konfigurasi PM2 (alternatif tanpa Docker). Jalankan: pm2 start ecosystem.config.cjs
// Jalankan di belakang Caddy/Nginx pada mesin yang sama; rahasia (ADMIN_PASSWORD, dll.) simpan di environment, bukan di file ini.
module.exports = {
  apps: [
    {
      name: "villa-talenta",
      script: "server.js",
      instances: 1, // sesi login disimpan di memori -> jangan cluster
      autorestart: true,
      max_memory_restart: "250M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOST: "127.0.0.1",
        TRUST_PROXY_HOPS: "1",
        COOKIE_SECURE: "1",
        // ALLOWED_HOSTS: "villatalenta.co.id,www.villatalenta.co.id",
      },
    },
  ],
};
