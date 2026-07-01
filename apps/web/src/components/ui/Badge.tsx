import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "active" | "critical" | "high" | "medium" | "low" | "info";
  className?: string;
}) {
  const tones = {
    neutral: "bg-[var(--surface-hover)] text-[var(--text-secondary)] border-[var(--border)]",
    active: "bg-[var(--accent-muted)] text-[#8fd4be] border-[rgba(61,154,130,0.3)]",
    critical: "badge-critical",
    high: "badge-high",
    medium: "badge-medium",
    low: "badge-low",
    info: "badge-info",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium uppercase tracking-wide",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, "active" | "neutral" | "medium" | "critical"> = {
    completed: "active",
    running: "medium",
    queued: "neutral",
    failed: "critical",
    pending: "neutral",
  };
  const tone = map[status] ?? "neutral";
  return (
    <Badge tone={tone} className="capitalize normal-case tracking-normal text-xs">
      {status}
    </Badge>
  );
}
