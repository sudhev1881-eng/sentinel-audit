import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { ensureDemoOrg } from "@/lib/seed";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FolderKanban } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const org = await ensureDemoOrg();
  const db = getDb();
  const projects = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.organizationId, org.id));

  return (
    <AppShell
      title="Projects"
      action={
        <Button href="/projects/new" variant="primary">
          New project
        </Button>
      }
    >
      <div className="space-y-3">
        {projects.map((p) => (
          <Link key={p.id} href={`/projects/${p.id}`} className="block group">
            <Card className="p-5 transition-[border-color,background] duration-150 group-hover:border-[var(--border-strong)] group-hover:bg-[var(--surface-hover)]">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--surface-inset)] border border-[var(--border)]">
                    <FolderKanban className="h-4 w-4 text-[var(--text-muted)]" />
                  </span>
                  <div>
                    <h2 className="font-medium text-[var(--text)] group-hover:text-[#b8e8d4] transition-colors">
                      {p.name}
                    </h2>
                    <p className="text-sm text-[var(--text-muted)] capitalize mt-0.5">
                      {p.type} project
                    </p>
                  </div>
                </div>
                <span className="text-xs text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors">
                  Open →
                </span>
              </div>
            </Card>
          </Link>
        ))}
        {projects.length === 0 && (
          <Card className="p-8 text-center">
            <p className="text-[var(--text-secondary)] text-sm mb-4">No projects yet.</p>
            <Button href="/projects/new" variant="secondary">
              Create your first project
            </Button>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
