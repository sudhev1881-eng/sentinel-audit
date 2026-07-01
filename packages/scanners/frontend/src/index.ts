import type { RawFinding, ScanContext, ScannerModule, ScannerResult } from "@sentinel/core";
import { readSourceFiles, lineNumberAt } from "@sentinel/scanner-shared";

const HTML_RULES: Array<{
  id: string;
  title: string;
  severity: RawFinding["severity"];
  pattern: RegExp;
  rootCause: string;
  invert?: boolean;
}> = [
  {
    id: "inline-event-handler",
    title: "Inline event handler may enable XSS",
    severity: "medium",
    pattern: /\bon\w+\s*=\s*["'][^"']*["']/i,
    rootCause: "Inline event handlers execute arbitrary JavaScript and are hard to sanitize.",
  },
  {
    id: "javascript-uri",
    title: "javascript: URI detected",
    severity: "high",
    pattern: /href\s*=\s*["']javascript:/i,
    rootCause: "javascript: links can execute script in the browser context.",
  },
  {
    id: "missing-csp",
    title: "No Content-Security-Policy meta tag",
    severity: "medium",
    pattern: /content-security-policy/i,
    rootCause: "CSP meta tags help mitigate XSS by restricting script sources.",
    invert: true,
  },
  {
    id: "external-script-no-integrity",
    title: "External script without integrity attribute",
    severity: "low",
    pattern: /<script[^>]+src\s*=\s*["']https?:\/\/[^"']+["'](?![^>]*integrity)/i,
    rootCause: "Third-party scripts without SRI can be tampered with at the CDN.",
  },
  {
    id: "dangerous-innerhtml",
    title: "innerHTML assignment in page script",
    severity: "high",
    pattern: /\.innerHTML\s*=/,
    rootCause: "Assigning unsanitized HTML enables DOM-based XSS.",
  },
  {
    id: "document-write",
    title: "document.write() usage",
    severity: "medium",
    pattern: /document\.write\s*\(/,
    rootCause: "document.write can inject markup and is a common XSS sink.",
  },
  {
    id: "form-get-password",
    title: "Password field submitted via GET",
    severity: "high",
    pattern: /<form[^>]+method\s*=\s*["']get["'][^>]*>[\s\S]*type\s*=\s*["']password["']/i,
    rootCause: "Passwords in GET requests appear in URLs, logs, and browser history.",
  },
  {
    id: "autocomplete-password",
    title: "Password field without autocomplete protection",
    severity: "low",
    pattern: /<input[^>]+type\s*=\s*["']password["'](?![^>]*autocomplete)/i,
    rootCause: "Password fields should use autocomplete='new-password' or 'current-password' appropriately.",
  },
  {
    id: "mixed-content",
    title: "HTTP resource referenced (mixed content risk)",
    severity: "medium",
    pattern: /(?:src|href)\s*=\s*["']http:\/\/[^"']+["']/i,
    rootCause: "HTTP assets on HTTPS pages are vulnerable to interception.",
  },
  {
    id: "target-blank-no-rel",
    title: "target=_blank without rel=noopener",
    severity: "low",
    pattern: /<a[^>]+target\s*=\s*["']_blank["'](?![^>]*rel\s*=\s*["'][^"']*noopener)/i,
    rootCause: "Links without noopener allow tab-nabbing attacks.",
  },
];

function analyzeHtml(content: string, filePath: string): RawFinding[] {
  const findings: RawFinding[] = [];

  for (const rule of HTML_RULES) {
    if (rule.invert) {
      if (!rule.pattern.test(content)) {
        findings.push({
          module: "frontend.client",
          title: rule.title,
          severity: rule.severity,
          confidence: 0.85,
          location: { file: filePath },
          rootCause: rule.rootCause,
          ruleId: rule.id,
        });
      }
      continue;
    }

    const match = rule.pattern.exec(content);
    if (match) {
      findings.push({
        module: "frontend.client",
        title: rule.title,
        severity: rule.severity,
        confidence: 0.8,
        location: { file: filePath, line: lineNumberAt(content, match.index) },
        rootCause: rule.rootCause,
        ruleId: rule.id,
      });
    }
  }

  return findings;
}

export const frontendScanner: ScannerModule = {
  id: "frontend.client",
  name: "Client-Side / HTML Security Analysis",
  category: "FRONTEND",
  supportedInputs: ["source_archive", "source_directory", "url"],
  async healthCheck() {
    return { status: "healthy", lastChecked: new Date() };
  },
  async run(ctx: ScanContext): Promise<ScannerResult> {
    const start = Date.now();
    if (!ctx.sourcePath) {
      return { module: "frontend.client", status: "skipped", findings: [], durationMs: 0 };
    }

    const files = await readSourceFiles(ctx.sourcePath);
    const htmlFiles = files.filter((f: { path: string }) => /\.html?$/i.test(f.path));
    const findings: RawFinding[] = [];

    for (const file of htmlFiles) {
      findings.push(...analyzeHtml(file.content, file.path));
    }

    return {
      module: "frontend.client",
      status: "completed",
      findings,
      durationMs: Date.now() - start,
    };
  },
};
