"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { RetroGrid } from "@/components/ui/retro-grid";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--surface-cream)] px-4 py-10 sm:px-6">
      <RetroGrid
        angle={65}
        cellSize={54}
        opacity={0.75}
        lineColor="var(--retro-grid-line)"
        fadeColor="var(--surface-cream)"
        fadeHeight={46}
        animationSpeed={10}
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="mb-6 flex items-center justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)] transition-opacity hover:opacity-85"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <Image
              src="/workslop_newlogo.png"
              alt="workslop logo"
              width={24}
              height={24}
              className="h-6 w-6 rounded-[6px] object-contain"
              priority
            />
            <span>workslop</span>
          </Link>
        </div>

        <motion.main
          initial={
            prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }
          }
          animate={
            prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.18 }
              : { type: "spring", bounce: 0, duration: 0.36 }
          }
          className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-8"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="mb-6 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              {eyebrow}
            </p>
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
              {title}
            </h1>
            <p className="text-sm text-[var(--ink-secondary)]">{subtitle}</p>
          </div>

          {children}

          <div className="mt-6 border-t border-[var(--border-hairline)] pt-5 text-center text-sm text-[var(--ink-secondary)]">
            {footer}
          </div>
        </motion.main>
      </div>
    </div>
  );
}
