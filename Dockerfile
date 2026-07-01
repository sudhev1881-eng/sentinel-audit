# Sentinel Audit — production image (web app + SQLite on persistent volume)

FROM node:20-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json tsconfig.json ./
COPY apps ./apps
COPY packages ./packages
COPY integrations ./integrations
RUN pnpm install --frozen-lockfile
RUN pnpm build:packages
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @sentinel/web build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV SENTINEL_USE_SQLITE=true
ENV DATABASE_URL=file:/data/sentinel.db

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
RUN mkdir -p /data /app/data/uploads && chown -R nextjs:nodejs /data /app/data

COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=nextjs:nodejs /app/fixtures ./fixtures

USER nextjs
EXPOSE 3000
VOLUME ["/data", "/app/data/uploads"]

CMD ["node", "apps/web/server.js"]
