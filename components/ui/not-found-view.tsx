"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Compass,
  HomeSimple,
  Search,
  Suitcase,
} from "iconoir-react";

const ENTRANCE_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.42,
};

const QUICK_LINKS = [
  {
    href: "/app",
    label: "Workspace",
    description: "Home dashboard & daily goals",
    icon: HomeSimple,
  },
  {
    href: "/app/jobs",
    label: "Find jobs",
    description: "PH internships & fresh-grad roles",
    icon: Search,
  },
  {
    href: "/app/applications",
    label: "Applications",
    description: "Track your Kanban pipeline",
    icon: Suitcase,
  },
] as const;

export function NotFoundView() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-canvas)] px-4 py-12 text-[var(--ink-primary)] sm:px-6">
      <motion.div
        initial={
          prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }
        }
        animate={
          prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
        }
        transition={ENTRANCE_SPRING}
        className="w-full max-w-xl space-y-5"
      >
        {/* Brand header */}
        <div className="flex items-center justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.03em] text-[var(--ink-primary)] transition-opacity hover:opacity-80"
          >
            <Image
              src="/workslop_newlogo.png"
              alt="workslop logo"
              width={26}
              height={26}
              className="h-[26px] w-[26px] rounded-[7px] object-contain"
              priority
            />
            <span>workslop</span>
          </Link>
        </div>

        {/* Main 404 Card */}
        <section className="rounded-[26px] bg-[var(--surface-cream)] p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-elevated)] px-3.5 py-1.5 font-mono text-xs font-semibold text-[var(--ink-muted)]">
              <Compass className="h-3.5 w-3.5 text-[#3b34a4] dark:text-[#a5a1ff]" strokeWidth={2.2} />
              <span>ERROR 404</span>
            </span>

            <p
              aria-hidden="true"
              className="mt-5 font-mono text-6xl font-bold leading-none tracking-[-0.04em] text-[var(--ink-primary)] sm:text-7xl"
            >
              404
            </p>

            <h1 className="mt-4 text-2xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[28px]">
              This page isn&apos;t available
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-muted)]">
              The link you followed may be broken, moved, or no longer exists.
              Head back to where you were or jump straight into workslop.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex h-10 items-center gap-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Go back</span>
              </button>

              <Link
                href="/"
                className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[#0b0c0b] px-5 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
              >
                <HomeSimple className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Return home</span>
              </Link>
            </div>
          </div>

          {/* Helpful quick-jump tiles */}
          <div className="mt-7 grid grid-cols-1 gap-2.5 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-3">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col gap-1.5 rounded-[18px] bg-[var(--surface-elevated)] p-3.5 transition-colors hover:bg-[var(--surface-stone)]/70"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--surface-cream)] text-[var(--ink-primary)]">
                    <Icon className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    {item.label}
                  </span>
                  <span className="text-[11px] leading-snug text-[var(--ink-muted)]">
                    {item.description}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </motion.div>
    </div>
  );
}
