import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--accent)] text-[#0a1210] hover:bg-[var(--accent-hover)] shadow-sm",
  secondary:
    "bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]",
  ghost:
    "text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)]",
  danger:
    "bg-[rgba(232,93,76,0.12)] text-[#f0a99f] border border-[rgba(232,93,76,0.3)] hover:bg-[rgba(232,93,76,0.18)]",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  href?: string;
  target?: string;
  children: ReactNode;
};

export function Button({
  variant = "primary",
  className,
  href,
  target,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium",
    "transition-[background,border-color,transform,box-shadow] duration-150 ease-out",
    "active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]",
    variants[variant],
    className
  );

  if (href) {
    return (
      <Link href={href} target={target} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
