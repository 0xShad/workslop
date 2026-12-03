import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Community } from "iconoir-react";

export const metadata: Metadata = {
  title: "Community · workslop",
  description:
    "Connect with fellow students, interns, and fresh graduates navigating their first career chapter.",
};

export default function CommunityPage() {
  return (
    <div className="space-y-6 py-2">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
          Community
        </p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
          Student &amp; Fresh Grad Community
        </h1>
      </div>

      <div className="rounded-[22px] bg-[var(--surface-cream)] p-8">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
          <Community className="h-6 w-6" strokeWidth={1.8} />
        </div>
        <h2 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Peer resume reviews &amp; interview prep threads are coming soon
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)]">
          We&apos;re building a calm, supportive space for Philippine students
          and fresh graduates to share OJT tips, portfolio feedback, and real
          interview experiences.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/app/jobs"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0b0c0b] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
          >
            Explore job matches
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
          <Link
            href="/app/studio"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--surface-elevated)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
          >
            Open AI Resume Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
