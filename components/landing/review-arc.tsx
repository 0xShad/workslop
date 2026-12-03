"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  NavArrowDown,
  NavArrowUp,
  Pause,
  Play,
  StarSolid,
} from "iconoir-react";

export interface StudentReview {
  id: string;
  name: string;
  role: string;
  rating: number;
  quote: string;
  toneBg: string;
  toneInk: string;
}

// Beta student & fresh-grad feedback — swap with verified launch quotes anytime
export const STUDENT_REVIEWS: StudentReview[] = [
  {
    id: "mika",
    name: "Mika Santos",
    role: "4th Yr BSCS · Diliman",
    rating: 5,
    quote:
      "I stopped blasting the same resume to 40 postings. Matching my real projects to each OJT listing got me three interviews in a week.",
    toneBg: "var(--tone-cobalt-pale)",
    toneInk: "#1e40af",
  },
  {
    id: "enzo",
    name: "Enzo Mendoza",
    role: "Fresh Grad · Full-Stack",
    rating: 5,
    quote:
      "Other AI tools kept inventing experience I didn't have. workslop only sharpens what I actually built—and asks before changing a word.",
    toneBg: "var(--tone-green-pale)",
    toneInk: "var(--status-positive)",
  },
  {
    id: "claire",
    name: "Claire Lim",
    role: "UI/UX Intern · Makati",
    rating: 5,
    quote:
      "Tracking applications used to be a messy spreadsheet. Now I see every interview, deadline, and resume version in one calm view.",
    toneBg: "var(--tone-purple-pale)",
    toneInk: "#5b21b6",
  },
  {
    id: "rafa",
    name: "Rafa Villanueva",
    role: "BSIT Senior · Cebu",
    rating: 5,
    quote:
      "The match breakdown told me exactly which skills from my capstone mattered most—and which one tool to brush up on before my call.",
    toneBg: "var(--tone-teal-pale)",
    toneInk: "#115e59",
  },
  {
    id: "trisha",
    name: "Trisha Bautista",
    role: "Junior Analyst · BGC",
    rating: 5,
    quote:
      "Clean PDF export without fighting margins for two hours. Easily the calmest part of my fresh-grad job hunt.",
    toneBg: "var(--tone-indigo-pale)",
    toneInk: "#3730a3",
  },
];

const READ_SECONDS = 6;
const ARC_ANGLE = 22;
const ARC_RADIUS = 250;
const ARC_CENTER_X = -188;
const ARC_CENTER_Y = 176;
const AVATAR_OUTER = 96;
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const RING_RADIUS = 43;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const QUOTE_VARIANTS = {
  hidden: {},
  show: {
    opacity: 1,
    y: 0,
    transition: {
      staggerChildren: 0.022,
      delayChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    y: -12,
    filter: "blur(4px)",
    transition: { duration: 0.24, ease: EASE_OUT },
  },
};

const WORD_VARIANTS = {
  hidden: { opacity: 0, y: 14, filter: "blur(5px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.45, ease: EASE_OUT },
  },
};

const LINE_VARIANTS = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: 0.25, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function ReviewArc() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.2 });
  const reducedMotion = useReducedMotion();

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);
  const elapsedRef = useRef(0);

  const total = STUDENT_REVIEWS.length;
  const current = STUDENT_REVIEWS[active];

  const goTo = useCallback(
    (index: number) => {
      elapsedRef.current = 0;
      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      }
      setActive(((index % total) + total) % total);
    },
    [total]
  );

  // Smooth requestAnimationFrame timer driving both the SVG progress ring and auto-advance
  useEffect(() => {
    if (reducedMotion || paused || hovered || !inView) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      elapsedRef.current += dt;

      const progress = Math.min(elapsedRef.current / READ_SECONDS, 1);
      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(
          RING_CIRCUMFERENCE * (1 - progress)
        );
      }

      if (elapsedRef.current >= READ_SECONDS) {
        elapsedRef.current = 0;
        setActive((prev) => (prev + 1) % total);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, paused, hovered, inView, total, active]);

  return (
    <section id="reviews" ref={sectionRef} className="scroll-mt-24 py-5 sm:py-6">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: "spring", bounce: 0, duration: 0.5 }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 sm:rounded-[28px] sm:p-10"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                Early Feedback
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
                Built with students &amp; fresh grads
              </h2>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3.5 py-1.5 text-sm font-semibold text-[var(--ink-primary)]">
              <StarSolid className="h-4 w-4 text-[#f59e0b]" />
              <span>5.0</span>
              <span className="font-normal text-[var(--ink-muted)]">
                · Beta cohort
              </span>
            </div>
          </div>

          <div className="grid items-center gap-6 md:grid-cols-[152px_1fr] md:gap-8 lg:grid-cols-[164px_1fr]">
            {/* Desktop orbital rotating arc anchored flush-left */}
            <div
              className="relative hidden h-[352px] select-none md:block"
              role="tablist"
              aria-label="Student testimonials"
            >
              {/* Subtle orbital track curve */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <circle
                  cx={ARC_CENTER_X}
                  cy={ARC_CENTER_Y}
                  r={ARC_RADIUS}
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
              </svg>

              {STUDENT_REVIEWS.map((review, index) => {
                // Shortest circular offset in [-2, 2]
                let offset = index - active;
                if (offset > total / 2) offset -= total;
                if (offset < -total / 2) offset += total;

                const rad = (offset * ARC_ANGLE * Math.PI) / 180;
                const x = ARC_CENTER_X + Math.cos(rad) * ARC_RADIUS;
                const y = ARC_CENTER_Y + Math.sin(rad) * ARC_RADIUS;
                const isActive = offset === 0;
                const scale = isActive ? 1 : Math.abs(offset) === 1 ? 0.72 : 0.54;
                const opacity = isActive
                  ? 1
                  : Math.abs(offset) === 1
                    ? 0.78
                    : 0.4;

                return (
                  <motion.button
                    key={review.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`View feedback from ${review.name}`}
                    onClick={() => goTo(index)}
                    animate={{
                      x: x - AVATAR_OUTER / 2,
                      y: y - AVATAR_OUTER / 2,
                      scale,
                      opacity,
                    }}
                    transition={{ type: "spring", bounce: 0, duration: 0.45 }}
                    className="absolute left-0 top-0 flex h-24 w-24 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  >
                    {isActive ? (
                      <svg
                        aria-hidden="true"
                        width={AVATAR_OUTER}
                        height={AVATAR_OUTER}
                        viewBox="0 0 96 96"
                        className="pointer-events-none absolute inset-0 -rotate-90"
                      >
                        <circle
                          cx="48"
                          cy="48"
                          r={RING_RADIUS}
                          fill="none"
                          stroke="var(--border-hairline)"
                          strokeWidth="3"
                        />
                        {!reducedMotion ? (
                          <circle
                            ref={ringRef}
                            cx="48"
                            cy="48"
                            r={RING_RADIUS}
                            fill="none"
                            stroke="var(--accent-primary)"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeDasharray={RING_CIRCUMFERENCE}
                            strokeDashoffset={RING_CIRCUMFERENCE}
                          />
                        ) : null}
                      </svg>
                    ) : null}

                    <span
                      className="flex h-[76px] w-[76px] items-center justify-center rounded-full text-xl font-semibold tracking-[-0.02em] shadow-xs"
                      style={{
                        backgroundColor: review.toneBg,
                        color: review.toneInk,
                      }}
                    >
                      {getInitials(review.name)}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Mobile compact avatar strip */}
            <div
              className="flex items-center justify-between gap-2 sm:justify-start sm:gap-3 md:hidden"
              role="tablist"
              aria-label="Student testimonials"
            >
              {STUDENT_REVIEWS.map((review, index) => {
                const isActive = index === active;
                return (
                  <button
                    key={review.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`View feedback from ${review.name}`}
                    onClick={() => goTo(index)}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-all sm:h-13 sm:w-13 sm:text-base ${
                      isActive
                        ? "ring-2 ring-[var(--accent-primary)] ring-offset-2"
                        : "opacity-60 hover:opacity-90"
                    }`}
                    style={{
                      backgroundColor: review.toneBg,
                      color: review.toneInk,
                    }}
                  >
                    {getInitials(review.name)}
                  </button>
                );
              })}
            </div>

            {/* Right column: word-by-word animated quote + controls */}
            <div className="flex min-h-[240px] flex-col justify-between gap-6">
              <div className="space-y-4">
                <div
                  className="flex items-center gap-1 text-[#f59e0b]"
                  aria-label={`${current.rating} out of 5 stars`}
                >
                  {Array.from({ length: current.rating }).map((_, idx) => (
                    <StarSolid key={idx} className="h-4 w-4" />
                  ))}
                </div>

                <div className="min-h-[120px]">
                  {reducedMotion ? (
                    <blockquote className="text-xl font-medium leading-snug tracking-[-0.025em] text-[var(--ink-primary)] sm:text-2xl lg:text-[26px]">
                      &ldquo;{current.quote}&rdquo;
                    </blockquote>
                  ) : (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.blockquote
                        key={current.id}
                        variants={QUOTE_VARIANTS}
                        initial="hidden"
                        animate="show"
                        exit="exit"
                        className="text-xl font-medium leading-snug tracking-[-0.025em] text-[var(--ink-primary)] sm:text-2xl lg:text-[26px]"
                      >
                        <span className="sr-only">{current.quote}</span>
                        <span aria-hidden="true">
                          {`“${current.quote}”`.split(/\s+/).map((word, idx) => (
                            <Fragment key={`${current.id}-${idx}`}>
                              <motion.span
                                variants={WORD_VARIANTS}
                                className="inline-block"
                              >
                                {word}
                              </motion.span>{" "}
                            </Fragment>
                          ))}
                        </span>
                      </motion.blockquote>
                    </AnimatePresence>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5">
                {reducedMotion ? (
                  <div>
                    <p className="text-base font-semibold text-[var(--ink-primary)]">
                      {current.name}
                    </p>
                    <p className="text-sm text-[var(--ink-muted)]">
                      {current.role}
                    </p>
                  </div>
                ) : (
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={current.id}
                      variants={LINE_VARIANTS}
                      initial="hidden"
                      animate="show"
                      exit="exit"
                    >
                      <p className="text-base font-semibold text-[var(--ink-primary)]">
                        {current.name}
                      </p>
                      <p className="text-sm text-[var(--ink-muted)]">
                        {current.role}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goTo(active - 1)}
                    aria-label="Previous review"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    <NavArrowUp className="h-4 w-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo(active + 1)}
                    aria-label="Next review"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    <NavArrowDown className="h-4 w-4" strokeWidth={2} />
                  </button>
                  {!reducedMotion ? (
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      aria-label={paused ? "Play reviews" : "Pause reviews"}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                    >
                      {paused ? (
                        <Play className="h-4 w-4" strokeWidth={2} />
                      ) : (
                        <Pause className="h-4 w-4" strokeWidth={2} />
                      )}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
