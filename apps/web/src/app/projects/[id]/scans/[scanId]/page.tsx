import { ensureDb } from "@/lib/db";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { SecurityFinding } from "@sentinel/findings";
import { FindingDetail } from "@/components/FindingDetail";
import { ScoreDashboard } from "@/components/ScoreDashboard";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function ScanResultsPage({
  params,
}: {
  params: Promise<{ id: string; scanId: string }>;
}) {
  const { id: projectId, scanId } = await params;
  await ensureDb();
  const db = getDb();

  const [scan] = await db
    .select()
    .from(schema.scans)
    .where(eq(schema.scans.id, scanId))
    .limit(1);

  if (!scan) notFound();

  const findingsRows = await db
    .select()
    .from(schema.findings)
    .where(eq(schema.findings.scanId, scanId));

  const scoresRows = await db
    .select()
    .from(schema.scores)
    .where(eq(schema.scores.scanId, scanId));

  const findings = findingsRows
    .map((r) => r.data as SecurityFinding)
    .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));

  const scores = Object.fromEntries(scoresRows.map((s) => [s.domain, s.value]));

  const metadata = scan.metadata as {
    moduleResults?: Array<{ module: string; status: string; count?: number }>;
  } | null;

  return (
    <AppShell
      title="Scan results"
      action={
        <Button
          href={`/api/projects/${projectId}/scans/${scanId}/report`}
          target="_blank"
          variant="secondary"
        >
          Export HTML report
        </Button>
      }
    >
      <div className="flex items-center gap-3 mb-8 -mt-2">
        <StatusBadge status={scan.status} />
        <span className="text-xs text-[var(--text-muted)] font-mono">{scanId.slice(0, 8)}…</span>
      </div>

      <ScoreDashboard scores={scores} findingCount={findings.length} />

      {metadata?.moduleResults && (
        <section className="mb-10">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Module results
          </h2>
          <div className="flex flex-wrap gap-2">
            {metadata.moduleResults.map((m) => (
              <Badge key={m.module} tone="neutral" className="normal-case font-mono text-[0.65rem]">
                {m.module}: {m.status}
                {m.count != null ? ` (${m.count})` : ""}
              </Badge>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-4">
          Findings ({findings.length})
        </h2>
        <div className="space-y-4">
          {findings.map((f) => (
            <FindingDetail key={f.id} finding={f} />
          ))}
          {findings.length === 0 && scan.status !== "completed" && (
            <p className="text-sm text-[var(--text-secondary)]">
              Scan in progress. Refresh when status is completed.
            </p>
          )}
          {findings.length === 0 && scan.status === "completed" && (
            <p className="text-sm text-[var(--low)]">No security findings detected.</p>
          )}
        </div>
      </section>
    </AppShell>
  );
}
