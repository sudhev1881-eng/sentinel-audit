FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    git curl ca-certificates python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

# Scanner CLIs (optional in dev; install when available)
RUN pip3 install --break-system-packages checkov 2>/dev/null || true

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/worker/package.json ./apps/worker/
COPY packages/ ./packages/

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
RUN pnpm install --frozen-lockfile 2>/dev/null || pnpm install

COPY . .
RUN pnpm --filter @sentinel/worker build

CMD ["pnpm", "--filter", "@sentinel/worker", "start"]
