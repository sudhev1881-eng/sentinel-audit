"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FolderKanban,
  ShieldCheck,
  Plug,
  Hexagon,
} from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/settings/authorization", label: "Authorization", icon: ShieldCheck },
  { href: "/settings/integrations", label: "Integrations", icon: Plug },
];

export function AppShell({
  children,
  title,
  action,
}: {
  children: React.ReactNode;
  title?: string;
  action?: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="px-5 py-5 border-b border-[var(--border)]">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-muted)] border border-[rgba(61,154,130,0.25)]">
              <Hexagon className="h-4 w-4 text-[var(--accent)]" strokeWidth={2.25} />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-tight">Sentinel</span>
              <span className="block text-[0.65rem] text-[var(--text-muted)] -mt-0.5">Audit</span>
            </span>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors duration-120",
                  active
                    ? "bg-[var(--accent-muted)] text-[#b8e8d4] font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0 opacity-80" strokeWidth={active ? 2.25 : 2} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-[var(--border)]">
          <p className="text-[0.65rem] text-[var(--text-muted)] leading-relaxed">
            Authorized defensive assessments only.
          </p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-elevated)]">
          <Link href="/dashboard" className="text-sm font-semibold">
            Sentinel Audit
          </Link>
        </header>

        {(title || action) && (
          <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-sm sticky top-0 z-10">
            {title && (
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">
                {title}
              </h1>
            )}
            {action}
          </div>
        )}

        <main className="flex-1 px-6 py-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

export function PageBack({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors mb-6"
    >
      <span aria-hidden>←</span> {children}
    </Link>
  );
}
