import { Card } from "@/components/ui/Card";

export function ScoreDashboard({
  scores,
  findingCount,
}: {
  scores: Record<string, number>;
  findingCount: number;
}) {
  const domains = [
    { key: "overall", label: "Overall" },
    { key: "dependencies", label: "Dependencies" },
    { key: "secure_coding", label: "Secure coding" },
    { key: "api", label: "API" },
    { key: "infrastructure", label: "Infrastructure" },
    { key: "cloud", label: "Cloud" },
    { key: "authentication", label: "Auth" },
    { key: "application_maturity", label: "Maturity" },
  ];

  return (
    <section className="mb-10">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Risk scores
        </h2>
        <span className="text-xs text-[var(--text-muted)] font-mono">
          {findingCount} findings
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {domains.map(({ key, label }) => {
          const value = scores[key] ?? 100;
          const ringColor =
            value >= 80
              ? "var(--low)"
              : value >= 60
                ? "var(--medium)"
                : "var(--critical)";
          return (
            <Card key={key} className="p-4 relative overflow-hidden">
              <div
                className="absolute inset-x-0 top-0 h-0.5 opacity-60"
                style={{ background: ringColor }}
              />
              <p
                className="text-2xl font-semibold tabular-nums tracking-tight"
                style={{ color: ringColor }}
              >
                {Math.round(value)}
              </p>
              <p className="text-[0.65rem] uppercase tracking-wider text-[var(--text-muted)] mt-1.5">
                {label}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
