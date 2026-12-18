FROM node:20-alpine
WORKDIR /app

COPY package.json server.js index.html ./
COPY assets ./assets
COPY admin ./admin

RUN mkdir -p /app/data /app/assets/uploads && chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
