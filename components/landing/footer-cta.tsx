"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight } from "iconoir-react";

interface FooterCtaProps {
  onOpenEarlyAccess: () => void;
}

const REVEAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.5,
};

export function FooterCta({ onOpenEarlyAccess }: FooterCtaProps) {
  return (
    <footer className="pb-14 pt-6">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={REVEAL_SPRING}
          className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-[var(--surface-night)] p-6 text-white sm:flex-row sm:items-center sm:rounded-[28px] sm:p-12"
        >
          <div className="max-w-lg space-y-2.5">
            <span className="inline-flex rounded-full bg-white/10 px-3.5 py-1 text-sm font-semibold text-[#bfdbfe]">
              Early Access
            </span>
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
              Ready for a calmer job search?
            </h2>
            <p className="text-base text-white/75 sm:text-lg">
              Built for students, interns, and fresh graduates.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenEarlyAccess}
            className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-white px-7 text-base font-semibold text-[#0a0a0a] transition-opacity hover:opacity-90 sm:h-13 sm:w-auto"
          >
            Join Early Access
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </motion.div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-hairline)] pt-6 text-sm text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <div className="inline-flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
            <Image
              src="/logo.png"
              alt="workslop logo"
              width={20}
              height={20}
              className="h-5 w-5 object-contain"
            />
            workslop
          </div>
          <p>Truthful AI job search &amp; application workspace.</p>
        </div>
      </div>
    </footer>
  );
}
