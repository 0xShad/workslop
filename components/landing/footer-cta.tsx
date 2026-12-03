"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "iconoir-react";

interface FooterCtaProps {
  onOpenEarlyAccess: () => void;
}

export function FooterCta({ onOpenEarlyAccess }: FooterCtaProps) {
  return (
    <footer className="px-4 pb-12 pt-8 sm:px-6 sm:pb-16">
      <div className="mx-auto max-w-[1200px] space-y-10">
        {/* Figma Spotlight Purple CTA Card (#3b34a4) */}
        <section className="flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[#3b34a4] p-8 text-white sm:flex-row sm:items-center sm:p-12">
          <div className="max-w-xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#6ab760]"
                aria-hidden="true"
              />
              <span>Free for students &amp; fresh graduates</span>
            </span>
            <h2 className="text-3xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-4xl">
              Ready for your first big step?
            </h2>
            <p className="text-sm leading-relaxed text-white/80 sm:text-base">
              Create your free account in seconds, import your CV, and organize
              every application in one calm place.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-[#0b0c0b] px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <span>Create free account</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>
            <button
              type="button"
              onClick={onOpenEarlyAccess}
              className="inline-flex h-12 items-center justify-center rounded-[14px] bg-white/15 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/25"
            >
              Join waitlist
            </button>
          </div>
        </section>

        {/* Minimal Footer Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
            <Image
              src="/logo.png"
              alt="workslop logo"
              width={18}
              height={18}
              className="h-4.5 w-4.5 object-contain dark:invert"
            />
            <span>workslop</span>
          </div>
          <p>
            Built for students, interns, and fresh graduates · Philippines &amp;
            beyond.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="transition-colors hover:text-[var(--ink-primary)]"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="transition-colors hover:text-[var(--ink-primary)]"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
