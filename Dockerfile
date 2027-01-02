# syntax=docker/dockerfile:1
# Parlino: the built app and the optional accounts API on port 4317.
# Deployment guide: deploy/README.md

FROM node:26-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY . .
RUN npm run build

FROM node:26-slim
# Password hashing and file serving share libuv's threadpool; the server uses at most half of it for hashing.
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4317 UV_THREADPOOL_SIZE=8
WORKDIR /app
# The app files stay owned by root; the server can only write to /app/data.
COPY package.json ./
COPY server ./server
COPY --from=build /app/dist ./dist
RUN mkdir -m 700 data && chown node:node data
USER node
VOLUME ["/app/data"]
EXPOSE 4317
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/api/me`).then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server/index.mjs"]
