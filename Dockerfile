# syntax=docker/dockerfile:1
# Villa Talenta — image produksi minimal (tanpa dependensi npm, non-root)
FROM node:22-alpine AS runtime

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

WORKDIR /app

# Hanya file yang dibutuhkan server (worker.js, wrangler, dokumen dev TIDAK ikut)
COPY --chown=node:node package.json server.js index.html ./
COPY --chown=node:node assets ./assets
COPY --chown=node:node admin ./admin

# Direktori data persisten (di-mount sebagai volume) dimiliki user non-root
RUN mkdir -p /app/data /app/assets/uploads \
 && chown -R node:node /app/data /app/assets/uploads \
 && rm -rf /app/assets/uploads/* /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
