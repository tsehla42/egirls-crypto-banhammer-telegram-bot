# syntax=docker/dockerfile:1

ARG NODE_VERSION=22.14.0

########## Build Stage ##########
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig.json ./
COPY src ./src

RUN --mount=type=cache,target=/root/.npm npm ci
RUN npm run compile

########## Runtime Stage: production-only dependencies ##########
FROM node:${NODE_VERSION}-alpine AS deps

WORKDIR /usr/src/app

COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

FROM node:${NODE_VERSION}-alpine
WORKDIR /usr/src/app

ENV NODE_ENV=production

# Only what dist/bot.js needs at runtime — no source, no scripts, no dev tooling.
COPY --from=deps /usr/src/app/node_modules ./node_modules
COPY --from=build /usr/src/app/dist ./dist
COPY package.json ./

# Create necessary directories and set permissions for node user
RUN mkdir -p logs data && chown -R node:node logs data

ARG GIT_SHA=unknown
LABEL git.sha=$GIT_SHA
ENV GIT_SHA=$GIT_SHA

# Run as non-root user
USER node

HEALTHCHECK --interval=60s --timeout=5s --start-period=60s CMD test $(( $(date +%s) - $(stat -c %Y /tmp/heartbeat) )) -lt 120

CMD ["node", "dist/bot.js"]
