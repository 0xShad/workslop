"use client";

import {
  BlurredTextTicker,
  type TickerItem,
} from "@/components/ui/blurred-text-ticker";

const EARLY_CAREER_ROLES: readonly TickerItem[] = [
  { label: "Software Interns", color: "#6366f1" },
  { label: "Fresh Graduates", color: "#34a45d" },
  { label: "UI/UX Designers", color: "#f97316" },
  { label: "Data Analysts", color: "#3b82f6" },
  { label: "Product Builders", color: "#a855f7" },
  { label: "First-Time Applicants", color: "#f43f5e" },
];

export function RoleTickerBand() {
  return (
    <section
      aria-label="Who workslop is built for"
      className="py-5 sm:py-6"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div
          className="flex flex-col items-center justify-center rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-5 py-10 text-center sm:rounded-[28px] sm:px-10 sm:py-14"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--surface-cream)] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#3b34a4]"
              aria-hidden="true"
            />
            <span>Built for</span>
          </span>
          <BlurredTextTicker
            texts={EARLY_CAREER_ROLES}
            speed={2300}
            blurPx={4.5}
            gap={10}
            alignment="center"
          />
          <p className="mt-4 max-w-md text-xs text-[var(--ink-muted)] sm:text-sm">
            Starting out in the Philippines and beyond — with truthful AI that
            never fabricates your story.
          </p>
        </div>
      </div>
    </section>
  );
}
