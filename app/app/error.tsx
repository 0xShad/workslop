"use client";

import Link from "next/link";
import { Refresh, WarningCircle } from "iconoir-react";

interface AppErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppError({ error, reset }: AppErrorProps) {
  return (
    <section
      role="alert"
      className="mx-auto max-w-xl rounded-[22px] border border-[var(--status-danger-border)] bg-[var(--surface-elevated)] p-6 sm:p-8"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
        <WarningCircle className="h-6 w-6" strokeWidth={2} />
      </div>

      <h1 className="mt-4 text-xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
        Something went wrong loading your workspace
      </h1>
      <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
        We couldn&apos;t load your latest workspace data right now. Try
        refreshing this view or returning to your dashboard.
      </p>

      {error.digest ? (
        <p className="mt-3 font-mono text-xs text-[var(--ink-muted)]">
          Reference: {error.digest}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
        >
          <Refresh className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>Try again</span>
        </button>

        <Link
          href="/app"
          className="inline-flex h-10 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          Reload Dashboard
        </Link>
      </div>
    </section>
  );
}
