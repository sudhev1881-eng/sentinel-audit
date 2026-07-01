import type { RawFinding, ScanContext, ScannerModule, ScannerResult } from "@sentinel/core";
import { readSourceFiles, lineNumberAt } from "@sentinel/scanner-shared";

const SECRET_PATTERNS: Array<{
  id: string;
  title: string;
  severity: RawFinding["severity"];
  pattern: RegExp;
  rootCause: string;
}> = [
  {
    id: "aws-access-key",
    title: "AWS Access Key ID detected",
    severity: "critical",
    pattern: /AKIA[0-9A-Z]{16}/,
    rootCause: "Hardcoded AWS credentials expose cloud infrastructure to unauthorized access.",
  },
  {
    id: "github-token",
    title: "GitHub personal access token detected",
    severity: "critical",
    pattern: /ghp_[a-zA-Z0-9]{36,}/,
    rootCause: "Exposed GitHub tokens grant repository and organization access.",
  },
  {
    id: "generic-api-key",
    title: "Generic API key pattern detected",
    severity: "high",
    pattern: /(?:api[_-]?key|apikey)\s*[:=]\s*['"][a-zA-Z0-9_\-]{20,}['"]/i,
    rootCause: "API keys in source code can be extracted from repositories or builds.",
  },
  {
    id: "private-key",
    title: "Private key material detected",
    severity: "critical",
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    rootCause: "Private keys in source control enable impersonation and data decryption.",
  },
  {
    id: "jwt-secret",
    title: "Hardcoded JWT secret",
    severity: "critical",
    pattern: /jwt[_-]?secret\s*[:=]\s*['"][^'"]{8,}['"]/i,
    rootCause: "JWT signing secrets in code allow token forgery.",
  },
  {
    id: "database-url",
    title: "Database connection string with credentials",
    severity: "critical",
    pattern: /(?:postgres|mysql|mongodb):\/\/[^:]+:[^@]+@/i,
    rootCause: "Database credentials in source enable direct data access.",
  },
  {
    id: "slack-webhook",
    title: "Slack webhook URL detected",
    severity: "high",
    pattern: /hooks\.slack\.com\/services\/T[a-zA-Z0-9_\/]+/,
    rootCause: "Webhook URLs allow posting messages to Slack channels.",
  },
  {
    id: "stripe-key",
    title: "Stripe API key detected",
    severity: "critical",
    pattern: /sk_live_[a-zA-Z0-9]{20,}/,
    rootCause: "Live Stripe keys enable payment processing and financial fraud.",
  },
];

export const secretsScanner: ScannerModule = {
  id: "secrets.gitleaks",
  name: "Secret Detection (Gitleaks-compatible)",
  category: "SECRETS",
  supportedInputs: ["source_archive", "source_directory"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    if (!ctx.sourcePath) {
      return { module: "secrets.gitleaks", status: "skipped", findings: [], durationMs: 0 };
    }
    const files = await readSourceFiles(ctx.sourcePath);
    const findings: RawFinding[] = [];

    for (const file of files) {
      for (const rule of SECRET_PATTERNS) {
        const match = rule.pattern.exec(file.content);
        if (match) {
          findings.push({
            module: "secrets.gitleaks",
            title: rule.title,
            severity: rule.severity,
            confidence: 0.9,
            location: { file: file.path, line: lineNumberAt(file.content, match.index) },
            rootCause: rule.rootCause,
            ruleId: rule.id,
          });
        }
      }
    }

    return {
      module: "secrets.gitleaks",
      status: "completed",
      findings,
      durationMs: Date.now() - start,
    };
  },
};
