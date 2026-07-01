import Link from "next/link";
import { Shield, Lock, Code, ArrowRight, FileCode } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function HomePage() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 70% -10%, rgba(61,154,130,0.15), transparent 55%), radial-gradient(ellipse 60% 40% at 10% 100%, rgba(212,184,74,0.06), transparent 50%)",
        }}
      />

      <header className="relative z-10 border-b border-[var(--border)] px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-muted)] border border-[rgba(61,154,130,0.25)]">
            <Shield className="w-4 h-4 text-[var(--accent)]" strokeWidth={2.25} />
          </span>
          <span className="font-semibold tracking-tight">Sentinel Audit</span>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link
            href="/dashboard"
            className="text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors px-3 py-2"
          >
            Dashboard
          </Link>
          <Button href="/dashboard" variant="primary">
            Start assessment
            <ArrowRight className="w-4 h-4" />
          </Button>
        </nav>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-start">
          <div>
            <p className="font-mono text-xs text-[var(--accent)] mb-5 tracking-wide">
              Defensive security · authorized testing only
            </p>
            <h1 className="font-display text-[2.75rem] sm:text-5xl lg:text-[3.25rem] font-normal leading-[1.08] tracking-tight text-[var(--text)] mb-6">
              Catch weaknesses{" "}
              <em className="italic text-[var(--text-secondary)]">before</em>{" "}
              someone else does.
            </h1>
            <p className="text-lg text-[var(--text-secondary)] leading-relaxed mb-10 max-w-xl">
              Upload source or HTML, run SAST and secret scans, and get plain-language
              fixes — built for teams who own what they test.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="/dashboard" variant="primary" className="px-6">
                Open dashboard
              </Button>
              <Button href="/settings/authorization" variant="secondary">
                Authorization policy
              </Button>
            </div>
          </div>

          <div className="space-y-3 lg:pt-8">
            {[
              {
                icon: FileCode,
                title: "HTML & source uploads",
                desc: "Drop a page or archive — we scan client-side risks, secrets, and dependencies.",
              },
              {
                icon: Lock,
                title: "Permission-first",
                desc: "Domain verification and attestation before any active URL testing.",
              },
              {
                icon: Code,
                title: "Developer-readable reports",
                desc: "Severity, confidence, file line numbers, and remediation you can act on.",
              },
            ].map(({ icon: Icon, title, desc }, i) => (
              <div
                key={title}
                className="group rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]/60 p-5 transition-[border-color,background] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface)]"
                style={{ marginLeft: i === 1 ? "1.5rem" : i === 2 ? "0.75rem" : 0 }}
              >
                <Icon
                  className="w-5 h-5 text-[var(--accent)] mb-3 opacity-90"
                  strokeWidth={1.75}
                />
                <h3 className="font-medium text-[var(--text)] mb-1">{title}</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
