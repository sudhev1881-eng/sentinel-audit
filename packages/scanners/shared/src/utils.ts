import { readdir, readFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";

const SOURCE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".java", ".cs", ".php", ".go",
  ".rs", ".rb", ".html", ".css", ".sql", ".yaml", ".yml", ".json",
  ".tf", ".hcl", ".dockerfile", ".sh", ".env", ".toml", ".xml",
]);

const SKIP_DIRS = new Set([
  "node_modules", ".git", "dist", "build", ".next", "coverage", "vendor",
]);

export async function walkDirectory(
  root: string,
  extensions = SOURCE_EXTENSIONS
): Promise<string[]> {
  const files: string[] = [];

  async function walk(dir: string) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await walk(full);
      } else if (extensions.has(extname(entry.name).toLowerCase()) || entry.name === "Dockerfile") {
        files.push(full);
      }
    }
  }

  await walk(root);
  return files;
}

export async function readSourceFiles(
  root: string
): Promise<Array<{ path: string; content: string }>> {
  const paths = await walkDirectory(root);
  const results: Array<{ path: string; content: string }> = [];
  for (const p of paths) {
    try {
      const s = await stat(p);
      if (s.size > 2_000_000) continue;
      const content = await readFile(p, "utf-8");
      results.push({ path: p.replace(root, "").replace(/^[/\\]/, ""), content });
    } catch {
      /* skip unreadable */
    }
  }
  return results;
}

export function lineNumberAt(content: string, index: number): number {
  return content.slice(0, index).split("\n").length;
}
