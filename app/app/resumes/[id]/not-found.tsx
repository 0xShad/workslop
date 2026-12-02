import Link from "next/link";
import { ArrowLeft, Page } from "iconoir-react";

export default function ResumeNotFound() {
  return (
    <div
      className="mx-auto max-w-lg rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-6 py-12 text-center"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-muted)]">
        <Page className="h-6 w-6" strokeWidth={1.9} />
      </div>
      <h1 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
        Resume not found
      </h1>
      <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
        This resume may have been deleted or belongs to a different account.
      </p>
      <Link
        href="/app/resumes"
        className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
        <span>Back to Resumes</span>
      </Link>
    </div>
  );
}
