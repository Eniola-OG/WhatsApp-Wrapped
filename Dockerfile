# The online server: Node + Chromium (to draw the slides) + emoji fonts
FROM node:26-slim
RUN apt-get update && apt-get install -y --no-install-recommends unzip chromium fonts-noto-color-emoji fonts-noto-core ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium CHROME_FLAGS="--no-sandbox --disable-dev-shm-usage" NODE_ENV=production
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev
COPY --chown=node:node . .
EXPOSE 10000
CMD ["node", "bot.mjs"]
