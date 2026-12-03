"use client";

import { BlurredTextTicker } from "@/components/ui/blurred-text-ticker";

const EARLY_CAREER_ROLES = [
  "Software Interns",
  "Fresh Graduates",
  "UI/UX Designers",
  "Data Analysts",
  "Product Builders",
  "First-Time Applicants",
] as const;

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
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            Built for
          </p>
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
