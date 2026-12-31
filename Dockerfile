# BestBot multisession — image de production
# Build : docker build -t best-king-bot .
# Run   : docker run --env-file .env -p 8080:8080 -v bestbot-data:/data best-king-bot

FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    MULTISESSION_DATA_DIR=/data
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data /app/temp /app/tmp /app/data \
    && chown -R node:node /data /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .
USER node
EXPOSE 8080
# Pas d'instruction VOLUME : Railway la refuse et fournit son propre volume
# monté sur /data. En Docker local, monter un volume : -v bestbot-data:/data
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--expose-gc", "--max-old-space-size=768", "index.js"]
