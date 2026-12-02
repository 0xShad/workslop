"use client";

import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  Check,
  MapPin,
  Spark,
} from "iconoir-react";
import { HeroGridBackground } from "@/components/ui/background-snippets";

interface HeroProps {
  onOpenEarlyAccess: () => void;
}

const HERO_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.5,
};

export function Hero({ onOpenEarlyAccess }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const cardY = useTransform(scrollYProgress, [0, 1], [0, -24]);

  // Subtle spring-smoothed pointer follow for the Sky Blue hero blob
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const pointerX = useSpring(rawPointerX, { stiffness: 45, damping: 24 });
  const pointerY = useSpring(rawPointerY, { stiffness: 45, damping: 24 });

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    const normX = (event.clientX - rect.left) / rect.width - 0.5;
    const normY = (event.clientY - rect.top) / rect.height - 0.5;
    rawPointerX.set(normX * 70);
    rawPointerY.set(normY * 50);
  }

  function handlePointerLeave() {
    rawPointerX.set(0);
    rawPointerY.set(0);
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative -mt-20 flex min-h-[80svh] items-center overflow-hidden bg-white pb-12 pt-28 sm:min-h-[82svh] sm:pb-24 sm:pt-36"
    >
      <HeroGridBackground pointerX={pointerX} pointerY={pointerY} />

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={HERO_SPRING}
            className="min-w-0 space-y-5 sm:space-y-6"
          >
            <h1 className="text-[2.35rem] font-semibold leading-[1.05] tracking-[-0.04em] text-[var(--ink-primary)] sm:text-6xl lg:text-[4.25rem]">
              Stop blind applying.{" "}
              <span className="text-[var(--accent-primary)]">
                Land roles that fit.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-xl">
              Match with real internships, tailor your resume truthfully with AI,
              and track every application in one place.
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5 sm:pt-2">
              <button
                type="button"
                onClick={onOpenEarlyAccess}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--ink-primary)] px-7 text-base font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 sm:h-13 sm:w-auto"
              >
                Join Early Access
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>

              <a
                href="#preview"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/90 px-6 text-base font-semibold text-[var(--ink-primary)] backdrop-blur-sm transition-colors hover:bg-[var(--surface-elevated)] sm:h-13 sm:w-auto"
              >
                Try live preview
                <ArrowDown
                  className="h-4 w-4 text-[var(--ink-muted)]"
                  strokeWidth={2}
                />
              </a>
            </div>
          </motion.div>

          {/* Clean floating preview stage */}
          <motion.div
            style={{ y: cardY }}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...HERO_SPRING, delay: 0.08 }}
            className="min-w-0 rounded-[24px] border border-[var(--border-hairline)] bg-white/80 p-3.5 backdrop-blur-md sm:rounded-[28px] sm:p-5"
          >
            <div className="space-y-3.5">
              <div
                className="rounded-[22px] bg-[var(--surface-elevated)] p-5"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-[var(--tone-green-pale)] px-3 py-1 text-xs font-semibold text-[#17643a]">
                      94% Fit
                    </span>
                    <p className="mt-2.5 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
                      Frontend Intern (OJT)
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--ink-muted)]">
                      <span>BGC Fintech Studio</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.8} />
                        BGC
                      </span>
                    </p>
                  </div>
                  <span className="rounded-xl bg-[var(--surface-cream)] px-3 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)]">
                    ₱18k
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {["React", "TypeScript", "Tailwind"].map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3 py-1 text-sm font-medium text-[var(--ink-secondary)]"
                    >
                      <Check
                        className="h-3.5 w-3.5 text-[var(--tone-green)]"
                        strokeWidth={2.2}
                      />
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="rounded-[22px] bg-[var(--surface-elevated)] p-4.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--tone-purple-pale)] text-[var(--tone-purple)]">
                    <Spark className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <p className="mt-3 text-[15px] font-semibold text-[var(--ink-primary)]">
                    Truthful AI
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    You approve every edit.
                  </p>
                </div>

                <div className="rounded-[22px] bg-[var(--surface-elevated)] p-4.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--tone-cobalt-pale)] text-[var(--tone-cobalt)]">
                    <Calendar className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <p className="mt-3 text-[15px] font-semibold text-[var(--ink-primary)]">
                    Thu · 2:00 PM
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    Interview reminder set.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
