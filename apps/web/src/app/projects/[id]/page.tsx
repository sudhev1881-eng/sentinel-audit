import { ensureDb } from "@/lib/db";
import { getDb, schema } from "@sentinel/db";
import { eq, desc } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await ensureDb();
  const db = getDb();

  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, id))
    .limit(1);

  if (!project) notFound();

  const scans = await db
    .select()
    .from(schema.scans)
    .where(eq(schema.scans.projectId, id))
    .orderBy(desc(schema.scans.createdAt));

  return (
    <AppShell
      title={project.name}
      action={
        <Button href={`/projects/${id}/scans/new`} variant="primary">
          New scan
        </Button>
      }
    >
      <Badge tone="neutral" className="capitalize normal-case mb-8 -mt-2">
        {project.type} project
      </Badge>

      <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
        Scan history
      </h2>
      <div className="space-y-2">
        {scans.map((scan) => (
          <Link key={scan.id} href={`/projects/${id}/scans/${scan.id}`} className="block group">
            <Card className="p-4 flex justify-between items-center transition-[border-color,background] duration-150 group-hover:border-[var(--border-strong)] group-hover:bg-[var(--surface-hover)]">
              <div className="flex items-center gap-3">
                <StatusBadge status={scan.status} />
                <span className="text-sm text-[var(--text-muted)] font-mono">
                  {scan.createdAt?.toLocaleString()}
                </span>
              </div>
              <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors">
                View findings →
              </span>
            </Card>
          </Link>
        ))}
        {scans.length === 0 && (
          <Card className="p-6 text-center">
            <p className="text-sm text-[var(--text-secondary)] mb-4">No scans yet.</p>
            <Button href={`/projects/${id}/scans/new`} variant="secondary">
              Run first assessment
            </Button>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
