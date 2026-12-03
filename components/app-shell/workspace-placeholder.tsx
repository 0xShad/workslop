import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "iconoir-react";

interface WorkspacePlaceholderProps {
  eyebrow: string;
  title: string;
  description: string;
  phaseLabel: string;
  icon: ReactNode;
  highlights: readonly string[];
  primaryAction?: {
    href: string;
    label: string;
  };
}

export function WorkspacePlaceholder({
  eyebrow,
  title,
  description,
  phaseLabel,
  icon,
  highlights,
  primaryAction = { href: "/app/profile", label: "Review your profile" },
}: WorkspacePlaceholderProps) {
  return (
    <section
      className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-8"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          {icon}
        </div>
        <span className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
          {phaseLabel}
        </span>
      </div>

      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
        {eyebrow}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
        {description}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {highlights.map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4 text-xs font-medium leading-relaxed text-[var(--ink-secondary)]"
          >
            {item}
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href={primaryAction.href}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
        >
          <span>{primaryAction.label}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
        </Link>
        <Link
          href="/app"
          className="inline-flex h-10 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          Back to Dashboard
        </Link>
      </div>
    </section>
  );
}
