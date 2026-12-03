"use client";

import Link from "next/link";
import { Page, Spark } from "iconoir-react";

interface ResumeHubTabsProps {
  active: "studio" | "resumes";
}

export function ResumeHubTabs({ active }: ResumeHubTabsProps) {
  return (
    <div
      role="navigation"
      aria-label="AI resume workspace sections"
      className="inline-flex rounded-full bg-[var(--surface-cream)] p-1.5"
    >
      <Link
        href="/app/studio"
        aria-current={active === "studio" ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
          active === "studio"
            ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-xs"
            : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        }`}
      >
        <Spark className="h-4 w-4" strokeWidth={1.9} />
        <span>AI Tailor</span>
      </Link>

      <Link
        href="/app/resumes"
        aria-current={active === "resumes" ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
          active === "resumes"
            ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-xs"
            : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        }`}
      >
        <Page className="h-4 w-4" strokeWidth={1.9} />
        <span>My Resumes</span>
      </Link>
    </div>
  );
}
