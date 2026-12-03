"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "iconoir-react";

type PhaseStatus = "current" | "planned" | "future";

interface RoadmapPhase {
  serial: string;
  id: string;
  phaseLabel: string;
  title: string;
  shortTitle: string;
  status: PhaseStatus;
  summary: string;
  items: readonly string[];
}

const ROADMAP_PHASES: ReadonlyArray<RoadmapPhase> = [
  {
    serial: "01",
    id: "phase-1",
    phaseLabel: "Phase 1 · Current",
    title: "MVP Workspace",
    shortTitle: "MVP Workspace",
    status: "current",
    summary:
      "The core early-career workspace for students and fresh graduates — built around truthful AI and calm organization.",
    items: [
      "Student profile, skills overview & 3D Career Pass",
      "Drag-and-drop Applications Kanban board",
      "Curated PH job matching, Resume Builder & Gemini AI Tailor",
    ],
  },
  {
    serial: "02",
    id: "phase-2",
    phaseLabel: "Phase 2 · Planned",
    title: "Live PH Job Aggregators & Smart Alerts",
    shortTitle: "Live PH Jobs",
    status: "planned",
    summary:
      "Fresh internship and entry-level roles pulled continuously from Philippine boards with instant alerts when high-fit openings appear.",
    items: [
      "Automated daily ingestion from PH job platforms",
      "Smart email & in-app alerts for high-match roles",
      "Saved search filters & salary range discovery",
    ],
  },
  {
    serial: "03",
    id: "phase-3",
    phaseLabel: "Phase 3 · Planned",
    title: "Interview Prep & AI Coach",
    shortTitle: "Interview Prep",
    status: "planned",
    summary:
      "Practice real technical and behavioral questions tailored to the exact role you applied for and your verified projects.",
    items: [
      "Interactive workspace walkthrough tour",
      "Role-specific mock interviews grounded in your resume",
      "Follow-up email & thank-you note drafts",
    ],
  },
  {
    serial: "04",
    id: "phase-4",
    phaseLabel: "Phase 4 · Future",
    title: "Global Expansion & Mobile",
    shortTitle: "Global & Mobile",
    status: "future",
    summary:
      "Expanding beyond the Philippines to global remote internships and entry-level opportunities, with a fast mobile companion.",
    items: [
      "Global remote & international early-career job feeds",
      "Multi-currency salary benchmarks",
      "Mobile companion for quick tracking & reminders",
    ],
  },
];

const FLOW_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.55,
};

export function RoadmapStepFlow() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);

  return (
    <div className="space-y-6 pb-12">
      {/* Minimal Editorial Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
          Roadmap
        </h1>
        <p className="max-w-lg text-sm text-[var(--ink-muted)]">
          Where workslop is today and what we&apos;re building next.
        </p>
      </div>

      {/* Top Spotlight Purple Hero Card (#3b34a4 — matches Home & Find Jobs) */}
      <section className="flex flex-col items-start justify-between gap-5 rounded-[22px] bg-[#3b34a4] p-6 text-white sm:flex-row sm:items-center sm:p-7">
        <div className="max-w-xl space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#6ab760]"
              aria-hidden="true"
            />
            <span>Phase 1 · Live Now</span>
          </span>
          <h2 className="text-xl font-bold leading-snug tracking-[-0.025em] sm:text-2xl">
            Building the calmest job-search workspace for students &amp; fresh
            grads.
          </h2>
          <p className="text-sm leading-relaxed text-white/80">
            We&apos;re shipping in focused phases — starting with the core MVP
            workspace today, followed by live PH job aggregators, interview
            prep, and global roles.
          </p>
        </div>

        <Link
          href="/app/feedback"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-[12px] bg-[#0b0c0b] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <span>Suggest a feature</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </Link>
      </section>

      {/* Ultra-Minimal Framer Step-Flow Stage */}
      <section
        aria-label="Product roadmap phases"
        className="rounded-[25px] bg-[var(--surface-cream)] p-3 sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:h-[400px] lg:flex-row">
          {ROADMAP_PHASES.map((phase, index) => {
            const isActive = index === activeIndex;
            const isCurrent = phase.status === "current";

            return (
              <motion.div
                key={phase.id}
                layout={!prefersReducedMotion}
                transition={
                  prefersReducedMotion ? { duration: 0.12 } : FLOW_SPRING
                }
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                role="button"
                tabIndex={0}
                aria-expanded={isActive}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(index);
                  }
                }}
                className={`relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] p-6 transition-colors ${
                  isActive
                    ? "bg-[var(--surface-elevated)] ring-1 ring-[var(--ink-primary)]/15 lg:flex-[3.4]"
                    : "bg-[var(--surface-elevated)]/60 hover:bg-[var(--surface-elevated)]/90 lg:flex-[1]"
                }`}
              >
                {/* Top Row: Oversized Serial Number + Subtle Status Dot */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-2xl font-semibold tracking-[-0.04em] transition-colors sm:text-[28px] ${
                      isActive
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-tertiary)]"
                    }`}
                  >
                    {phase.serial}
                  </span>

                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]"
                    title={phase.phaseLabel}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isCurrent
                          ? "bg-[#34a45d]"
                          : "bg-[var(--border-strong)]"
                      }`}
                    />
                    {isActive ? (
                      <span>
                        {isCurrent
                          ? "Current"
                          : phase.status === "planned"
                            ? "Planned"
                            : "Future"}
                      </span>
                    ) : null}
                  </span>
                </div>

                {/* Body: Expanded Detail vs Quiet Compact Rail */}
                <AnimatePresence mode="wait" initial={false}>
                  {isActive ? (
                    <motion.div
                      key={`${phase.id}-expanded`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -4 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.12 }
                          : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="mt-6 flex flex-1 flex-col justify-end gap-5"
                    >
                      <div className="space-y-2">
                        <h2 className="text-2xl font-bold leading-tight tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[26px]">
                          {phase.title}
                        </h2>
                        <p className="max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {phase.summary}
                        </p>
                      </div>

                      <ul className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                        {phase.items.map((item) => (
                          <li
                            key={item}
                            className="flex items-baseline gap-2.5 text-[13px] font-medium text-[var(--ink-secondary)]"
                          >
                            <span
                              className="font-mono text-xs text-[var(--ink-tertiary)]"
                              aria-hidden="true"
                            >
                              —
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`${phase.id}-compact`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="mt-8 space-y-1"
                    >
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--ink-tertiary)]">
                        {isCurrent ? "Current" : `Phase ${index + 1}`}
                      </p>
                      <h2 className="text-sm font-semibold leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                        {phase.shortTitle}
                      </h2>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Quiet 1-line link to Send feedback */}
      <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--ink-muted)]">
        <span>Have an idea for Phase 2 or beyond?</span>
        <Link
          href="/app/feedback"
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)] transition-opacity hover:opacity-75"
        >
          <span>Send feedback</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
        </Link>
      </div>
    </div>
  );
}
