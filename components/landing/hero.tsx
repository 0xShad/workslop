"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Spark } from "iconoir-react";

interface HeroProps {
  onOpenEarlyAccess: () => void;
}

const HERO_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.55,
};

export function Hero({ onOpenEarlyAccess }: HeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const [heroImgMissing, setHeroImgMissing] = useState(false);

  return (
    <section className="px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-[1200px]">
        {/* Centered Editorial Copy */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={HERO_SPRING}
          className="mx-auto flex max-w-3xl flex-col items-center text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-cream)] px-4 py-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            <span
              className="h-2 w-2 rounded-full bg-[#34a45d]"
              aria-hidden="true"
            />
            <span>Phase 1 Live · Built for PH students &amp; fresh grads</span>
          </span>

          <h1 className="mt-6 text-4xl font-bold leading-[1.06] tracking-[-0.04em] text-[var(--ink-primary)] sm:text-6xl">
            Land roles that fit,
            <br />
            without the chaos.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
            Match with curated internships, tailor your resume truthfully with
            Gemini AI, and drag every application across your Kanban board in
            one calm workspace.
          </p>

          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--ink-primary)] px-7 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 sm:w-auto"
            >
              <span>Get started free</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>

            <button
              type="button"
              onClick={onOpenEarlyAccess}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--surface-cream)] px-6 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] sm:w-auto"
            >
              <Spark className="h-4 w-4" strokeWidth={2} />
              <span>Join early access</span>
            </button>
          </div>
        </motion.div>

        {/* Warm Cream Showcase Stage with Live App Screenshot */}
        <motion.div
          initial={
            prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...HERO_SPRING, delay: prefersReducedMotion ? 0 : 0.08 }}
          className="mt-12 rounded-[26px] bg-[var(--surface-cream)] p-3 sm:mt-16 sm:p-5"
        >
          <div className="overflow-hidden rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
            {/* Minimal Browser Top Bar */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
              </div>
              <span className="rounded-full bg-[var(--surface-cream)] px-3 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                workslop.app/app
              </span>
              <span className="w-10" aria-hidden="true" />
            </div>

            {!heroImgMissing ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/screenshots/home.png"
                alt="workslop Home Dashboard live screenshot"
                onError={() => setHeroImgMissing(true)}
                className="block aspect-[16/10] w-full object-cover object-top"
              />
            ) : (
              /* Graceful Figma-matched fallback until Playwright captures public/screenshots/home.png */
              <div className="grid aspect-[16/10] grid-cols-1 gap-4 bg-[var(--surface-canvas)] p-6 sm:grid-cols-12 sm:p-8">
                <div className="hidden flex-col justify-between rounded-[18px] bg-[var(--surface-cream)] p-4 sm:col-span-3 sm:flex">
                  <div className="space-y-2.5">
                    <div className="h-5 w-24 rounded-md bg-[var(--ink-primary)]/85" />
                    <div className="space-y-1.5 pt-2">
                      {["Home", "Find jobs", "Applications", "AI resume"].map(
                        (item, idx) => (
                          <div
                            key={item}
                            className={`rounded-full px-3 py-2 text-xs font-semibold ${
                              idx === 0
                                ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                                : "text-[var(--ink-muted)]"
                            }`}
                          >
                            {item}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                  <div className="rounded-full bg-[var(--ink-primary)] px-3 py-2 text-center text-[11px] font-semibold text-[var(--ink-inverse)]">
                    + Quick log app
                  </div>
                </div>

                <div className="flex flex-col gap-4 sm:col-span-9">
                  <div className="flex flex-col justify-between gap-3 rounded-[20px] bg-[#3b34a4] p-6 text-white">
                    <span className="w-fit rounded-full bg-[#6ab760] px-2.5 py-0.5 text-[10px] font-semibold">
                      Spotlight · PH Early-Career
                    </span>
                    <p className="text-xl font-bold tracking-[-0.03em] sm:text-2xl">
                      Discover roles matched to your real skills.
                    </p>
                    <p className="font-mono text-xs text-white/75">
                      Run npm run capture:screenshots to display your live
                      workspace here.
                    </p>
                  </div>

                  <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
                    {[
                      { label: "Kanban Pipeline", value: "5 stages" },
                      { label: "Gemini AI Tailor", value: "Truthful diff" },
                      { label: "3D Career Pass", value: "Interactive" },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="flex flex-col justify-between rounded-[18px] bg-[var(--surface-cream)] p-4"
                      >
                        <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {stat.label}
                        </span>
                        <span className="font-mono text-base font-bold text-[var(--ink-primary)]">
                          {stat.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
