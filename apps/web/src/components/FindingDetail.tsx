import type { SecurityFinding } from "@sentinel/findings";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const severityTone: Record<string, "critical" | "high" | "medium" | "low" | "info"> = {
  critical: "critical",
  high: "high",
  medium: "medium",
  low: "low",
  info: "info",
};

export function FindingDetail({ finding }: { finding: SecurityFinding }) {
  const tone = severityTone[finding.severity] ?? "info";

  return (
    <Card className="overflow-hidden">
      <CardBody className="!p-0">
        <div className="flex gap-3 border-l-[3px] border-l-[var(--accent)] px-5 py-4 bg-[var(--surface-inset)]/50">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone={tone}>{finding.severity}</Badge>
              <span className="text-xs text-[var(--text-muted)] font-mono">
                {Math.round(finding.confidence * 100)}% confidence
              </span>
              {finding.enrichedByAi && (
                <Badge tone="active" className="normal-case">
                  AI enriched
                </Badge>
              )}
            </div>
            <h3 className="text-base font-medium text-[var(--text)] leading-snug mb-1">
              {finding.title}
            </h3>
            <p className="text-xs font-mono text-[var(--text-muted)] truncate">
              {finding.location.file && (
                <>
                  {finding.location.file}
                  {finding.location.line != null && `:${finding.location.line}`}
                </>
              )}
              {finding.location.endpoint && finding.location.endpoint}
              {finding.location.resource && ` — ${finding.location.resource}`}
            </p>
          </div>
        </div>

        <dl className="grid gap-4 px-5 py-5 text-sm border-t border-[var(--border)]">
          {[
            ["Root cause", finding.rootCause],
            ["Why it matters", finding.whyItMatters],
            ["How attackers may discover it", finding.attackerDiscovery],
            ["Potential impact", finding.impact],
            ["Remediation", finding.remediation],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                {label}
              </dt>
              <dd className="text-[var(--text-secondary)] leading-relaxed">{value}</dd>
            </div>
          ))}

          {finding.secureExample && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Secure example
              </dt>
              <dd>
                <pre className="font-mono text-xs bg-[var(--surface-inset)] border border-[var(--border)] p-4 rounded-[var(--radius-md)] overflow-x-auto text-[#a8dcc4]">
                  {finding.secureExample}
                </pre>
              </dd>
            </div>
          )}

          {finding.owaspCategories && finding.owaspCategories.length > 0 && (
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                OWASP
              </dt>
              <dd className="text-[var(--text-secondary)]">
                {finding.owaspCategories.join(", ")}
              </dd>
            </div>
          )}

          <div>
            <dt className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-2">
              References
            </dt>
            <dd className="flex flex-wrap gap-2">
              {finding.references.map((r) => (
                <a
                  key={r}
                  href={r}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-[var(--accent)] hover:text-[var(--accent-hover)] border border-[var(--border)] rounded-full px-2.5 py-1 transition-colors"
                >
                  {new URL(r).hostname}
                </a>
              ))}
            </dd>
          </div>
        </dl>
      </CardBody>
    </Card>
  );
}
