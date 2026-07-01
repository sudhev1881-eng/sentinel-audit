#Requires -Version 5.1
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "=== Sentinel Audit — Windows Setup ===" -ForegroundColor Cyan

# Ensure .env exists
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example"
}

$env:SENTINEL_USE_SQLITE = "true"
$env:DATABASE_URL = "file:./data/sentinel.db"

Write-Host "`n[1/4] Installing dependencies (corepack pnpm)..." -ForegroundColor Yellow
corepack pnpm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n[2/4] Building packages..." -ForegroundColor Yellow
corepack pnpm build:packages
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n[3/4] Configuring environment (SQLite — no Docker)..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "data" | Out-Null
@"
SENTINEL_USE_SQLITE=true
DATABASE_URL=file:../../data/sentinel.db
"@ | Set-Content -Path "apps\web\.env.local" -Encoding utf8

Write-Host "`n[4/4] Starting web app at http://localhost:3000 ..." -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop.`n" -ForegroundColor Gray
corepack pnpm dev
