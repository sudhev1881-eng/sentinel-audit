import type { RawFinding, ScanContext, ScannerModule, ScannerResult } from "@sentinel/core";
import { readSourceFiles, lineNumberAt } from "@sentinel/scanner-shared";

const SAST_RULES: Array<{
  id: string;
  title: string;
  severity: RawFinding["severity"];
  pattern: RegExp;
  rootCause: string;
  languages?: string[];
}> = [
  {
    id: "sql-injection",
    title: "Potential SQL injection via string concatenation",
    severity: "high",
    pattern: /(?:query|execute)\s*\(\s*[`'"].*?\$\{|(?:query|execute)\s*\(\s*[^)]*\+/i,
    rootCause: "User input may be concatenated into SQL queries without parameterization.",
  },
  {
    id: "xss-innerhtml",
    title: "Potential XSS via innerHTML assignment",
    severity: "high",
    pattern: /\.innerHTML\s*=/,
    rootCause: "Assigning unsanitized content to innerHTML can enable cross-site scripting.",
  },
  {
    id: "dangerous-eval",
    title: "Use of eval() detected",
    severity: "critical",
    pattern: /\beval\s*\(/,
    rootCause: "eval() executes arbitrary code and must never process untrusted input.",
  },
  {
    id: "command-injection",
    title: "Potential command injection via exec/spawn",
    severity: "critical",
    pattern: /(?:exec|execSync|spawn)\s*\([^)]*\+|child_process\.(?:exec|spawn)\s*\(\s*[`'"].*\$\{/,
    rootCause: "Shell commands built from user input may allow command injection.",
  },
  {
    id: "insecure-deserialization",
    title: "Insecure deserialization pattern",
    severity: "high",
    pattern: /pickle\.loads|yaml\.load\s*\(|unserialize\s*\(/,
    rootCause: "Deserializing untrusted data can lead to remote code execution.",
  },
  {
    id: "weak-crypto-md5",
    title: "Weak cryptographic hash (MD5/SHA1)",
    severity: "medium",
    pattern: /createHash\s*\(\s*['"]md5['"]|createHash\s*\(\s*['"]sha1['"]|hashlib\.md5|hashlib\.sha1/,
    rootCause: "MD5 and SHA1 are cryptographically broken for security-sensitive use.",
  },
  {
    id: "missing-csrf",
    title: "State-changing route without CSRF protection hint",
    severity: "medium",
    pattern: /app\.(?:post|put|delete|patch)\s*\([^)]+\)/,
    rootCause: "POST/PUT/DELETE endpoints should implement CSRF protection.",
  },
  {
    id: "jwt-none-alg",
    title: "JWT algorithm set to 'none'",
    severity: "critical",
    pattern: /algorithm\s*:\s*['"]none['"]|alg\s*:\s*['"]none['"]/i,
    rootCause: "JWT 'none' algorithm allows token forgery.",
  },
  {
    id: "path-traversal",
    title: "Potential path traversal",
    severity: "high",
    pattern: /readFile(?:Sync)?\s*\([^)]*\+|path\.join\s*\([^)]*req\./,
    rootCause: "File paths constructed from user input may allow directory traversal.",
  },
  {
    id: "unsafe-redirect",
    title: "Open redirect via user-controlled URL",
    severity: "medium",
    pattern: /redirect\s*\(\s*req\.(?:query|body|params)|res\.redirect\s*\(\s*[^'"]/,
    rootCause: "Redirects to user-supplied URLs enable phishing attacks.",
  },
];

async function runSemgrepPatterns(ctx: ScanContext): Promise<RawFinding[]> {
  if (!ctx.sourcePath) return [];
  const files = await readSourceFiles(ctx.sourcePath);
  const findings: RawFinding[] = [];

  for (const file of files) {
    for (const rule of SAST_RULES) {
      const match = rule.pattern.exec(file.content);
      if (match) {
        findings.push({
          module: "sast.semgrep",
          title: rule.title,
          severity: rule.severity,
          confidence: 0.75,
          location: {
            file: file.path,
            line: lineNumberAt(file.content, match.index),
          },
          rootCause: rule.rootCause,
          ruleId: rule.id,
        });
      }
    }
  }
  return findings;
}

export const sastScanner: ScannerModule = {
  id: "sast.semgrep",
  name: "SAST (Semgrep-compatible)",
  category: "SAST",
  supportedInputs: ["source_archive", "source_directory"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    try {
      const findings = await runSemgrepPatterns(ctx);
      return {
        module: "sast.semgrep",
        status: "completed",
        findings,
        durationMs: Date.now() - start,
      };
    } catch (e) {
      return {
        module: "sast.semgrep",
        status: "failed",
        findings: [],
        error: e instanceof Error ? e.message : "Unknown error",
        durationMs: Date.now() - start,
      };
    }
  },
};
