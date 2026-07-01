# Deploying Sentinel Audit

You can host this app in several ways. **No code changes required** — pick one path below.

---

## Option 1: Railway (easiest — recommended)

One container, persistent database + uploads, works like local dev.

1. Push the repo to GitHub:
   ```bash
   cd sentinel-audit
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USER/sentinel-audit.git
   git push -u origin main
   ```

2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub** → select the repo.

3. Railway reads [`railway.toml`](railway.toml) and builds the [`Dockerfile`](Dockerfile).

4. In Railway **Variables**, set:
   | Variable | Value |
   |----------|--------|
   | `NEXT_PUBLIC_APP_URL` | Your Railway URL (e.g. `https://sentinel-audit-production.up.railway.app`) |
   | `AUTH_SECRET` | Long random string |
   | `SENTINEL_USE_SQLITE` | `true` |
   | `DATABASE_URL` | `file:/data/sentinel.db` |

5. Add a **Volume** mounted at `/data` (and optionally `/app/data/uploads`).

6. Deploy. Open the generated URL.

**Cost:** Railway free tier / ~$5/mo hobby plan.

---

## Option 2: Docker on any VPS (DigitalOcean, Hetzner, etc.)

```bash
cd sentinel-audit
cp .env.production.example .env
# Edit .env — set AUTH_SECRET and NEXT_PUBLIC_APP_URL

docker compose -f docker-compose.prod.yml up -d --build
```

Open `http://YOUR_SERVER_IP:3000`

Put **Caddy** or **nginx** in front for HTTPS.

---

## Option 3: Vercel (web only)

Good for a public demo; use **Neon Postgres** (SQLite does not persist on serverless).

1. Push repo to GitHub.

2. [vercel.com](https://vercel.com) → **Import** → select repo.

3. Set **Root Directory** to `apps/web`.

4. Environment variables:
   | Variable | Value |
   |----------|--------|
   | `SENTINEL_USE_SQLITE` | `false` |
   | `DATABASE_URL` | Neon Postgres connection string |
   | `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` |
   | `AUTH_SECRET` | Random string |

5. After deploy, run schema push once (from your machine):
   ```bash
   DATABASE_URL="your-neon-url" SENTINEL_USE_SQLITE=false corepack pnpm db:push
   ```

6. Scans run **inline** (no Redis worker needed).

**Note:** File uploads on Vercel are ephemeral unless you configure S3/R2 (`S3_*` env vars).

---

## Option 4: Fly.io

```bash
fly launch --dockerfile Dockerfile
fly volumes create sentinel_data --size 1
```

In `fly.toml`, mount the volume at `/data`, set env vars from [`.env.production.example`](.env.production.example), then:

```bash
fly deploy
```

---

## What runs in production

| Component | Local dev | Production (Docker/Railway) |
|-----------|-----------|------------------------------|
| Web | Next.js :3000 | Same |
| Database | SQLite file | SQLite on volume **or** Postgres |
| Scans | Inline (no Redis) | Inline by default |
| Uploads | `data/uploads/` | Persistent volume |

Optional later: Redis worker (`pnpm worker`), S3 storage, custom domain.

---

## Custom domain

- **Railway / Fly:** Add domain in dashboard → point DNS CNAME.
- **Vercel:** Project Settings → Domains.
- Update `NEXT_PUBLIC_APP_URL` to match.

---

## Quick checklist before going live

- [ ] `AUTH_SECRET` set to a strong random value
- [ ] `NEXT_PUBLIC_APP_URL` matches your public URL
- [ ] Persistent volume for `/data` (SQLite + uploads)
- [ ] HTTPS enabled (platform default or reverse proxy)
- [ ] Authorization terms understood — defensive audits only
