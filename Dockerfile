# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS builder
# Native build deps for better-sqlite3/canvas
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ pkg-config \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# DATABASE_URL is needed at build only if code imports prisma client generated at build time;
# this app uses better-sqlite3 directly and schema.prisma is present but not wired to runtime.
ARG DATABASE_URL="file:./dev.db"
ARG SITE_URL="http://localhost:3006"
ARG SITE_ENV=""
ARG NEXT_PUBLIC_APP_URL="http://localhost:3006"
ARG NEXT_PUBLIC_CALCOM_URL=""
ARG NEXT_PUBLIC_CALCOM_DISCOVERY_EVENT_TYPE_ID=""
ARG NEXT_PUBLIC_CALCOM_DELIVERY_EVENT_TYPE_ID=""
ARG NEXT_PUBLIC_ADMIN_API_TOKEN=""
ENV DATABASE_URL=$DATABASE_URL
ENV SITE_URL=$SITE_URL
ENV SITE_ENV=$SITE_ENV
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_CALCOM_URL=$NEXT_PUBLIC_CALCOM_URL
ENV NEXT_PUBLIC_CALCOM_DISCOVERY_EVENT_TYPE_ID=$NEXT_PUBLIC_CALCOM_DISCOVERY_EVENT_TYPE_ID
ENV NEXT_PUBLIC_CALCOM_DELIVERY_EVENT_TYPE_ID=$NEXT_PUBLIC_CALCOM_DELIVERY_EVENT_TYPE_ID
ENV NEXT_PUBLIC_ADMIN_API_TOKEN=$NEXT_PUBLIC_ADMIN_API_TOKEN
RUN pnpm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3006
ENV HOSTNAME=0.0.0.0
ENV DATABASE_PATH=/data/dev.db

# Runtime libs for canvas
RUN apt-get update && apt-get install -y --no-install-recommends \
    libcairo2 libpango-1.0-0 libpangocairo-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs

# Next.js standalone output (includes traced node_modules + server.js)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# App reads/writes SQLite at DATABASE_PATH (defaults to /app/dev.db). Keep /app and /data writable.
RUN mkdir -p /data && chown nextjs:nodejs /app /data

USER nextjs
EXPOSE 3006
CMD ["node", "server.js"]
