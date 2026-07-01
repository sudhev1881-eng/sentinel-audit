import { resolve, join, dirname } from "node:path";
import { existsSync, readFileSync } from "node:fs";

function findMonorepoRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    dir = dirname(dir);
  }
  return process.cwd();
}

/** Resolve source directory for inline scans (no S3/Redis required). */
export function resolveScanSourcePath(storageKey?: string): string | undefined {
  const repoRoot = findMonorepoRoot();
  const fixtures = join(repoRoot, "fixtures", "vulnerable-sample");

  if (storageKey) {
    const localPath = join(process.cwd(), "data", "uploads", storageKey);
    if (existsSync(localPath)) return localPath;
    const altPath = join(repoRoot, "data", "uploads", storageKey);
    if (existsSync(altPath)) return altPath;
    if (existsSync(fixtures)) return fixtures;
  }

  if (existsSync(fixtures)) return fixtures;
  if (existsSync(join(process.cwd(), "fixtures", "vulnerable-sample"))) {
    return join(process.cwd(), "fixtures", "vulnerable-sample");
  }

  return undefined;
}

export function getUploadManifest(storageKey: string): {
  uploadType?: "html" | "archive";
  fileName?: string;
} | null {
  try {
    const base = resolveScanSourcePath(storageKey);
    if (!base) return null;
    const manifestPath = join(base, "manifest.json");
    if (!existsSync(manifestPath)) return null;
    const raw = readFileSync(manifestPath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
