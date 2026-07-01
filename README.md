# Sentinel Audit

AI-powered **defensive security assessment** platform — runs on Windows **without Docker**.

## One-command start (Windows PowerShell)

```powershell
cd "C:\Users\Sudhev Mathew Abi\sentinel-audit"
.\scripts\start.ps1
```

Open **http://localhost:3000**

## Host it online

Full guide: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**

| Platform | Best for | Setup |
|----------|----------|--------|
| **[Railway](https://railway.app)** | Easiest — recommended | Connect GitHub repo → uses included `Dockerfile` → add volume at `/data` |
| **Docker VPS** | Your own server | `docker compose -f docker-compose.prod.yml up -d --build` |
| **[Vercel](https://vercel.com)** | Demo / frontend | Root: `apps/web` + Neon Postgres (see deployment doc) |
| **Fly.io** | Global edge | `fly launch` + persistent volume |

Minimum env vars for production: `NEXT_PUBLIC_APP_URL`, `AUTH_SECRET`, `SENTINEL_USE_SQLITE=true`, `DATABASE_URL=file:/data/sentinel.db`

## Manual start (if you prefer step-by-step)

```powershell
cd "C:\Users\Sudhev Mathew Abi\sentinel-audit"

# 1. Install (use corepack pnpm — NOT bare pnpm)
corepack pnpm install

# 2. Build shared packages
corepack pnpm build:packages

# 3. Environment (SQLite — no Docker)
$env:SENTINEL_USE_SQLITE = "true"
# Tables are created automatically on first request (no db:push needed)

# 4. Start dashboard
corepack pnpm dev
```

## CLI scan (no server required)

```powershell
cd "C:\Users\Sudhev Mathew Abi\sentinel-audit"
corepack pnpm build:packages
corepack pnpm cli fixtures/vulnerable-sample
```

## What runs locally without Docker

| Service | Dev mode |
|---------|----------|
| Database | **SQLite** (`data/sentinel.db`) |
| Redis | **Not required** — scans run inline |
| MinIO/S3 | **Not required** — uses sample fixtures |
| Postgres | Optional (production only) |

## Environment

Copy `.env.example` to `.env`. Key variables:

```
SENTINEL_USE_SQLITE=true
DATABASE_URL=file:./data/sentinel.db
```

The web app reads `apps/web/.env.local` (created automatically by `start.ps1`).

## Optional: Docker (production-like)

Only needed if you want Postgres + Redis + MinIO:

```powershell
docker compose -f docker/docker-compose.yml up -d
$env:SENTINEL_USE_SQLITE = "false"
$env:DATABASE_URL = "postgresql://sentinel:sentinel@localhost:5432/sentinel"
corepack pnpm db:push
corepack pnpm worker   # separate terminal
corepack pnpm dev
```

## Troubleshooting

| Error | Fix |
|-------|-----|
| `pnpm: CommandNotFoundException` | Use `corepack pnpm` instead of `pnpm` |
| `docker: CommandNotFoundException` | Use SQLite mode — Docker is optional |
| Port 3000 in use | `corepack pnpm --filter @sentinel/web dev -- --port 3001` |
| DB errors on first run | Delete `data/sentinel.db` and restart — tables auto-recreate |
