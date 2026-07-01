import { getDb, schema } from "@sentinel/db";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ensureDemoOrg } from "@/lib/seed";
import { getCapabilityMatrix } from "@sentinel/core";
import { initScanners } from "@sentinel/scanners";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StatusBadge } from "@/components/ui/Badge";

initScanners();

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const org = await ensureDemoOrg();
  const db = getDb();

  const projects = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.organizationId, org.id))
    .orderBy(desc(schema.projects.createdAt));

  const recentScans = await db
    .select({
      scan: schema.scans,
      project: schema.projects,
    })
    .from(schema.scans)
    .innerJoin(schema.projects, eq(schema.scans.projectId, schema.projects.id))
    .where(eq(schema.scans.organizationId, org.id))
    .orderBy(desc(schema.scans.createdAt))
    .limit(5);

  const capabilities = getCapabilityMatrix();
  const activeCount = capabilities.filter((c) => !c.plannedPhase).length;

  return (
    <AppShell
      title="Overview"
      action={
        <Button href="/projects/new" variant="primary">
          New project
        </Button>
      }
    >
      <section className="grid sm:grid-cols-3 gap-4 mb-10">
        <StatCard label="Projects" value={projects.length} />
        <StatCard label="Recent scans" value={recentScans.length} />
        <StatCard
          label="Active scanners"
          value={activeCount}
          sub={`${capabilities.length} modules total`}
        />
      </section>

      <section className="mb-10">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
          Recent scans
        </h2>
        <Card className="overflow-hidden">
          {recentScans.length === 0 ? (
            <CardBody>
              <p className="text-[var(--text-secondary)] text-sm">
                No scans yet. Create a project and run your first assessment.
              </p>
            </CardBody>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="text-left p-4">Project</th>
                    <th className="text-left p-4">Status</th>
                    <th className="text-left p-4">Created</th>
                    <th className="text-left p-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {recentScans.map(({ scan, project }) => (
                    <tr key={scan.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="p-4 font-medium">{project.name}</td>
                      <td className="p-4">
                        <StatusBadge status={scan.status} />
                      </td>
                      <td className="p-4 text-[var(--text-muted)] font-mono text-xs">
                        {scan.createdAt?.toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <Link
                          href={`/projects/${project.id}/scans/${scan.id}`}
                          className="text-sm text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
                        >
                          View results →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
          Scanner modules
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {capabilities.map((cap) => (
            <Card key={cap.id} className="p-4">
              <div className="flex justify-between items-start gap-2 mb-2">
                <span className="text-sm font-medium leading-snug">{cap.name}</span>
                <Badge tone={cap.plannedPhase ? "neutral" : "active"}>
                  {cap.plannedPhase ? `Phase ${cap.plannedPhase}` : "Active"}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] font-mono">{cap.category}</p>
            </Card>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <Card className="p-5">
      <p className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-2">{label}</p>
      <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {sub && <p className="text-xs text-[var(--text-muted)] mt-1.5">{sub}</p>}
    </Card>
  );
}
