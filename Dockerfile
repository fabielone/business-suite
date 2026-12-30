# syntax=docker/dockerfile:1
# Standalone client. The private platform repository is never a build input.
FROM node:22.23.4-bookworm-slim@sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d AS web
WORKDIR /client
COPY package.json package-lock.json ./
COPY vendor/ ./vendor/
COPY apps/web/package.json ./apps/web/package.json
COPY packages/offline/package.json ./packages/offline/package.json
RUN npm ci --include=dev --ignore-scripts --no-audit --no-fund
COPY scripts/verify-platform.mjs ./scripts/
COPY packages/offline ./packages/offline
COPY apps/web ./apps/web
RUN npm run platform:verify && npm run build:release

FROM caddy:2.11.7-alpine@sha256:e70b164da81ef698b3ad19af799ea6086ce6d9e48ed4079eb9fe26f6fbf14ee5
COPY --from=web /client/apps/web/dist-operations/ /srv/
COPY deploy/Caddyfile /etc/caddy/Caddyfile
ENV XDG_CONFIG_HOME=/tmp/config XDG_DATA_HOME=/tmp/data
# Drop the base image's bind capability. The platform drops all Linux
# capabilities and the unprivileged web process listens on port 8080.
RUN cp /usr/bin/caddy /tmp/caddy && mv /tmp/caddy /usr/bin/caddy
USER 1000:1000
RUN caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/sharedapi/healthz || exit 1
