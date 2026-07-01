import type { SecurityFinding } from "@sentinel/findings";
import type { ScanScores } from "@sentinel/scoring";
import { getSeverityDistribution } from "@sentinel/scoring";

export interface ReportData {
  scanId: string;
  projectName: string;
  completedAt: Date;
  findings: SecurityFinding[];
  scores: ScanScores;
  moduleResults?: Array<{ module: string; status: string; count: number }>;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function generateHtmlReport(data: ReportData): string {
  const dist = getSeverityDistribution(data.findings);
  const criticalCount = dist.critical + dist.high;

  const findingsHtml = data.findings
    .slice(0, 100)
    .map(
      (f) => `
    <article class="finding severity-${f.severity}">
      <header>
        <span class="badge">${f.severity.toUpperCase()}</span>
        <span class="confidence">${Math.round(f.confidence * 100)}% confidence</span>
        <h3>${escapeHtml(f.title)}</h3>
      </header>
      <dl>
        <dt>Location</dt><dd>${escapeHtml(f.location.file ?? f.location.endpoint ?? "N/A")}${f.location.line ? `:${f.location.line}` : ""}</dd>
        <dt>Root cause</dt><dd>${escapeHtml(f.rootCause)}</dd>
        <dt>Why it matters</dt><dd>${escapeHtml(f.whyItMatters)}</dd>
        <dt>How attackers may discover it</dt><dd>${escapeHtml(f.attackerDiscovery)}</dd>
        <dt>Impact</dt><dd>${escapeHtml(f.impact)}</dd>
        <dt>Remediation</dt><dd>${escapeHtml(f.remediation)}</dd>
        ${f.secureExample ? `<dt>Secure example</dt><dd><pre><code>${escapeHtml(f.secureExample)}</code></pre></dd>` : ""}
        <dt>References</dt><dd>${f.references.map((r) => `<a href="${escapeHtml(r)}">${escapeHtml(r)}</a>`).join(", ")}</dd>
      </dl>
    </article>`
    )
    .join("");

  const roadmap = data.findings
    .filter((f) => f.severity === "critical" || f.severity === "high")
    .slice(0, 10)
    .map((f, i) => `<li><strong>Priority ${i + 1}:</strong> ${escapeHtml(f.title)} — ${escapeHtml(f.remediation.slice(0, 120))}...</li>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Security Assessment Report — ${escapeHtml(data.projectName)}</title>
  <style>
    :root { --bg: #0a0a0f; --surface: #12121a; --text: #e8e8ed; --muted: #8888a0; --critical: #ff4466; --high: #ff8844; --medium: #ffcc44; --low: #44aa88; }
    body { font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 2rem; line-height: 1.6; }
    .dashboard { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; margin: 2rem 0; }
    .score-card { background: var(--surface); padding: 1.5rem; border-radius: 8px; text-align: center; }
    .score-value { font-size: 2.5rem; font-weight: 700; }
    .finding { background: var(--surface); margin: 1rem 0; padding: 1.5rem; border-radius: 8px; border-left: 4px solid var(--muted); }
    .severity-critical { border-left-color: var(--critical); }
    .severity-high { border-left-color: var(--high); }
    .severity-medium { border-left-color: var(--medium); }
    .badge { background: var(--critical); padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.75rem; }
    pre { background: #1a1a24; padding: 1rem; overflow-x: auto; border-radius: 4px; }
    h1, h2 { letter-spacing: -0.02em; }
    .executive { background: var(--surface); padding: 2rem; border-radius: 8px; margin-bottom: 2rem; }
  </style>
</head>
<body>
  <h1>Defensive Security Assessment Report</h1>
  <p class="muted">Project: ${escapeHtml(data.projectName)} | Scan: ${escapeHtml(data.scanId)} | ${data.completedAt.toISOString()}</p>

  <section class="executive">
    <h2>Executive Summary</h2>
    <p>This authorized defensive security assessment identified <strong>${data.findings.length}</strong> findings,
    including <strong>${criticalCount}</strong> critical or high severity issues requiring immediate attention.</p>
    <p>Overall security score: <strong>${data.scores.overall}/100</strong></p>
  </section>

  <section class="dashboard">
    <div class="score-card"><div class="score-value">${data.scores.overall}</div><div>Overall</div></div>
    <div class="score-card"><div class="score-value">${data.scores.dependencies}</div><div>Dependencies</div></div>
    <div class="score-card"><div class="score-value">${data.scores.secure_coding}</div><div>Secure Coding</div></div>
    <div class="score-card"><div class="score-value">${data.scores.api}</div><div>API</div></div>
    <div class="score-card"><div class="score-value">${data.scores.infrastructure}</div><div>Infrastructure</div></div>
  </section>

  <section>
    <h2>Severity Distribution</h2>
    <p>Critical: ${dist.critical} | High: ${dist.high} | Medium: ${dist.medium} | Low: ${dist.low} | Info: ${dist.info}</p>
  </section>

  <section>
    <h2>Prioritized Remediation Roadmap</h2>
    <ol>${roadmap || "<li>No critical/high findings — maintain current security practices.</li>"}</ol>
  </section>

  <section>
    <h2>Findings</h2>
    ${findingsHtml || "<p>No findings detected.</p>"}
  </section>

  <footer style="margin-top: 3rem; color: var(--muted); font-size: 0.875rem;">
    Generated by Sentinel Audit — Authorized defensive security assessment only.
    Mapped to OWASP Top 10 and industry best practices.
  </footer>
</body>
</html>`;
}

export function generateJsonReport(data: ReportData): string {
  return JSON.stringify(
    {
      scanId: data.scanId,
      projectName: data.projectName,
      completedAt: data.completedAt.toISOString(),
      scores: data.scores,
      severityDistribution: getSeverityDistribution(data.findings),
      findings: data.findings,
      remediationRoadmap: data.findings
        .filter((f) => f.severity === "critical" || f.severity === "high")
        .map((f) => ({ title: f.title, remediation: f.remediation, priority: f.priorityScore })),
    },
    null,
    2
  );
}

export async function generatePdfReport(html: string): Promise<Buffer> {
  // PDF generation via HTML — in production use puppeteer/playwright
  // For foundation: return HTML as buffer with pdf mime hint for storage
  return Buffer.from(html, "utf-8");
}
