import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function IntegrationsPage() {
  const integrations = [
    { name: "GitHub", status: "Phase 4", desc: "PR checks and inline review comments" },
    { name: "GitLab", status: "Phase 5", desc: "Merge request annotations" },
    { name: "Slack", status: "Phase 4", desc: "Scan completion notifications" },
    { name: "Jira", status: "Phase 5", desc: "Create tickets from findings" },
    { name: "VS Code", status: "Phase 6", desc: "Inline diagnostics via CLI" },
  ];

  return (
    <AppShell title="Integrations">
      <div className="max-w-2xl space-y-3">
        {integrations.map((i) => (
          <Card key={i.name} className="p-5 flex justify-between items-start gap-4">
            <div>
              <h2 className="font-medium text-[var(--text)]">{i.name}</h2>
              <p className="text-sm text-[var(--text-muted)] mt-1">{i.desc}</p>
            </div>
            <Badge tone="neutral" className="shrink-0 normal-case">
              {i.status}
            </Badge>
          </Card>
        ))}
        <p className="text-xs text-[var(--text-muted)] pt-4 leading-relaxed">
          Configure GitHub App credentials in environment variables. See{" "}
          <code className="font-mono text-[var(--text-secondary)] bg-[var(--surface)] px-1.5 py-0.5 rounded">
            integrations/github-app
          </code>{" "}
          for setup.
        </p>
      </div>
    </AppShell>
  );
}
