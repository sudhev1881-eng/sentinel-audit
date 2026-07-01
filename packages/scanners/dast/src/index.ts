import type { RawFinding, ScanContext, ScannerModule, ScannerResult } from "@sentinel/core";
import { readSourceFiles } from "@sentinel/scanner-shared";

const REQUIRED_HEADERS: Array<{
  header: string;
  title: string;
  severity: RawFinding["severity"];
  rootCause: string;
}> = [
  {
    header: "content-security-policy",
    title: "Missing Content-Security-Policy header",
    severity: "medium",
    rootCause: "CSP mitigates XSS by restricting script and resource origins.",
  },
  {
    header: "strict-transport-security",
    title: "Missing Strict-Transport-Security (HSTS)",
    severity: "medium",
    rootCause: "HSTS prevents downgrade attacks and cookie hijacking over HTTP.",
  },
  {
    header: "x-frame-options",
    title: "Missing X-Frame-Options header",
    severity: "low",
    rootCause: "Clickjacking protection requires frame denial headers.",
  },
  {
    header: "x-content-type-options",
    title: "Missing X-Content-Type-Options header",
    severity: "low",
    rootCause: "nosniff prevents MIME-type confusion attacks.",
  },
  {
    header: "referrer-policy",
    title: "Missing Referrer-Policy header",
    severity: "low",
    rootCause: "Referrer policy controls leakage of URL paths to third parties.",
  },
];

async function checkUrlHeaders(url: string): Promise<RawFinding[]> {
  const findings: RawFinding[] = [];
  try {
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "SentinelAudit/1.0 (authorized assessment)" },
    });

    for (const req of REQUIRED_HEADERS) {
      if (!res.headers.get(req.header)) {
        findings.push({
          module: "dast.headers",
          title: req.title,
          severity: req.severity,
          confidence: 0.95,
          location: { endpoint: url },
          rootCause: req.rootCause,
          ruleId: `missing-${req.header}`,
        });
      }
    }

    const setCookie = res.headers.get("set-cookie");
    if (setCookie && !/;\s*Secure/i.test(setCookie) && url.startsWith("https")) {
      findings.push({
        module: "dast.headers",
        title: "Cookie missing Secure flag",
        severity: "medium",
        confidence: 0.9,
        location: { endpoint: url },
        rootCause: "Cookies without Secure flag may be transmitted over HTTP.",
        ruleId: "cookie-secure",
      });
    }
    if (setCookie && !/;\s*HttpOnly/i.test(setCookie)) {
      findings.push({
        module: "dast.headers",
        title: "Cookie missing HttpOnly flag",
        severity: "medium",
        confidence: 0.9,
        location: { endpoint: url },
        rootCause: "Session cookies accessible to JavaScript are vulnerable to XSS theft.",
        ruleId: "cookie-httponly",
      });
    }
  } catch (e) {
    findings.push({
      module: "dast.headers",
      title: "Target URL unreachable",
      severity: "info",
      confidence: 1,
      location: { endpoint: url },
      rootCause: e instanceof Error ? e.message : "Connection failed",
      ruleId: "unreachable",
    });
  }
  return findings;
}

async function checkTls(url: string): Promise<RawFinding[]> {
  if (!url.startsWith("https://")) {
    return [{
      module: "dast.tls",
      title: "Site not served over HTTPS",
      severity: "high",
      confidence: 1,
      location: { endpoint: url },
      rootCause: "Unencrypted HTTP exposes data to interception.",
      ruleId: "no-https",
    }];
  }
  return [];
}

export const dastScanner: ScannerModule = {
  id: "dast.passive",
  name: "Passive DAST (Headers/TLS)",
  category: "DAST",
  supportedInputs: ["url"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    const findings: RawFinding[] = [];

    if (ctx.targetUrl) {
      findings.push(...await checkTls(ctx.targetUrl));
      findings.push(...await checkUrlHeaders(ctx.targetUrl));
    }

    return {
      module: "dast.passive",
      status: "completed",
      findings,
      durationMs: Date.now() - start,
    };
  },
};

export const iacScanner: ScannerModule = {
  id: "iac.checkov",
  name: "IaC Security (Checkov-compatible)",
  category: "IAC",
  supportedInputs: ["source_archive", "source_directory", "iac_files"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    if (!ctx.sourcePath) {
      return { module: "iac.checkov", status: "skipped", findings: [], durationMs: 0 };
    }

    const files = await readSourceFiles(ctx.sourcePath);
    const findings: RawFinding[] = [];
    const iacPatterns = [
      { pattern: /0\.0\.0\.0\/0/, title: "Security group allows all inbound traffic", severity: "high" as const },
      { pattern: /acl\s*=\s*"public-read"/, title: "S3 bucket ACL set to public-read", severity: "critical" as const },
      { pattern: /privileged:\s*true/, title: "Container running in privileged mode", severity: "high" as const },
      { pattern: /hostNetwork:\s*true/, title: "Pod using host network", severity: "high" as const },
    ];

    for (const file of files) {
      if (!/\.(tf|yaml|yml|json)$/.test(file.path) && !file.path.includes("Dockerfile")) continue;
      for (const rule of iacPatterns) {
        if (rule.pattern.test(file.content)) {
          findings.push({
            module: "iac.checkov",
            title: rule.title,
            severity: rule.severity,
            confidence: 0.8,
            location: { file: file.path },
            rootCause: "Infrastructure configuration violates security best practices.",
          });
        }
      }
    }

    return { module: "iac.checkov", status: "completed", findings, durationMs: Date.now() - start };
  },
};

export const containerScanner: ScannerModule = {
  id: "container.trivy",
  name: "Container Security (Trivy-compatible)",
  category: "CONTAINER",
  supportedInputs: ["source_archive", "source_directory", "container_manifest"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    if (!ctx.sourcePath) {
      return { module: "container.trivy", status: "skipped", findings: [], durationMs: 0 };
    }

    const files = await readSourceFiles(ctx.sourcePath);
    const findings: RawFinding[] = [];

    for (const file of files) {
      if (!/Dockerfile|docker-compose/.test(file.path)) continue;
      if (/FROM\s+\w+:latest/i.test(file.content)) {
        findings.push({
          module: "container.trivy",
          title: "Docker image uses :latest tag",
          severity: "medium",
          confidence: 0.95,
          location: { file: file.path },
          rootCause: "Floating tags prevent reproducible builds and may pull vulnerable images.",
        });
      }
      if (/USER\s+root/i.test(file.content) || !/USER\s+/i.test(file.content)) {
        findings.push({
          module: "container.trivy",
          title: "Container may run as root",
          severity: "medium",
          confidence: 0.7,
          location: { file: file.path },
          rootCause: "Root containers increase blast radius if compromised.",
        });
      }
    }

    return { module: "container.trivy", status: "completed", findings, durationMs: Date.now() - start };
  },
};
