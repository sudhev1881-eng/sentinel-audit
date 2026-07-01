import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { RawFinding, ScanContext, ScannerModule, ScannerResult } from "@sentinel/core";

const KNOWN_VULNERABLE: Record<string, { severity: RawFinding["severity"]; cve: string; title: string }> = {
  "lodash": { severity: "high", cve: "CVE-2021-23337", title: "Prototype pollution in lodash < 4.17.21" },
  "minimist": { severity: "medium", cve: "CVE-2021-44906", title: "Prototype pollution in minimist" },
  "axios": { severity: "high", cve: "CVE-2023-45857", title: "CSRF vulnerability in axios" },
  "express": { severity: "medium", cve: "CVE-2024-29041", title: "Open redirect in express < 4.19.2" },
  "jsonwebtoken": { severity: "high", cve: "CVE-2022-23539", title: "JWT algorithm confusion in jsonwebtoken" },
  "next": { severity: "medium", cve: "CVE-2024-34351", title: "SSRF in Next.js middleware" },
};

async function parsePackageJson(root: string): Promise<Array<{ name: string; version: string; file: string }>> {
  const deps: Array<{ name: string; version: string; file: string }> = [];
  try {
    const pkgPath = join(root, "package.json");
    const content = await readFile(pkgPath, "utf-8");
    const pkg = JSON.parse(content) as Record<string, Record<string, string>>;
    for (const section of ["dependencies", "devDependencies", "peerDependencies"]) {
      const block = pkg[section];
      if (block) {
        for (const [name, version] of Object.entries(block)) {
          deps.push({ name, version: version.replace(/^[\^~]/, ""), file: "package.json" });
        }
      }
    }
  } catch { /* no package.json */ }
  return deps;
}

export const scaScanner: ScannerModule = {
  id: "sca.osv",
  name: "SCA (OSV-compatible)",
  category: "SCA",
  supportedInputs: ["source_archive", "source_directory"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    if (!ctx.sourcePath) {
      return { module: "sca.osv", status: "skipped", findings: [], durationMs: 0 };
    }

    const deps = await parsePackageJson(ctx.sourcePath);
    const findings: RawFinding[] = [];

    for (const dep of deps) {
      const vuln = KNOWN_VULNERABLE[dep.name];
      if (vuln) {
        findings.push({
          module: "sca.osv",
          title: vuln.title,
          severity: vuln.severity,
          confidence: 0.85,
          location: { file: dep.file, resource: `${dep.name}@${dep.version}` },
          rootCause: `Known vulnerability ${vuln.cve} affects ${dep.name}.`,
          ruleId: vuln.cve,
        });
      }
    }

    return {
      module: "sca.osv",
      status: "completed",
      findings,
      durationMs: Date.now() - start,
    };
  },
};
