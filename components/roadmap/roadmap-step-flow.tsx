"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CheckCircle,
  Compass,
  KanbanBoard,
  Page,
  Spark,
  Suitcase,
  User,
} from "iconoir-react";

type PhaseStatus = "shipped" | "in_progress" | "up_next";

interface RoadmapPhase {
  serial: string;
  id: string;
  title: string;
  shortTitle: string;
  timeframe: string;
  status: PhaseStatus;
  summary: string;
  highlights: string[];
  ctaHref: string;
  ctaLabel: string;
  accentBg: string;
  accentText: string;
}

const ROADMAP_PHASES: ReadonlyArray<RoadmapPhase> = [
  {
    serial: "01",
    id: "foundation",
    title: "Core Workspace & 3D Career Pass",
    shortTitle: "Core & Pass",
    timeframe: "Phase 1 · Live",
    status: "shipped",
    summary:
      "Student onboarding, verified profile & experience timeline, interactive 3D WebGL Career Pass with front/back flip, and unified Home dashboard.",
    highlights: [
      "Supabase Auth & strict Row Level Security",
      "Interactive 3D lanyard Career Pass + skills overview",
      "Dedicated /settings workspace & dark mode toggle",
    ],
    ctaHref: "/app/profile",
    ctaLabel: "Open Career Pass",
    accentBg: "bg-[#dff3e7] dark:bg-[#163322]",
    accentText: "text-[#17643a] dark:text-[#86efac]",
  },
  {
    serial: "02",
    id: "pipeline",
    title: "Kanban Tracker & PH Job Matching",
    shortTitle: "Kanban & Jobs",
    timeframe: "Phase 2 · Live",
    status: "shipped",
    summary:
      "Drag-and-drop Applications Kanban board paired with transparent skill-by-skill matching across curated Philippine internships and fresh-grad roles.",
    highlights: [
      "5-stage drag-and-drop Kanban board + List view",
      "Transparent match scores grounded in real skills",
      "Follow-up reminders, notes & activity timeline",
    ],
    ctaHref: "/app/applications",
    ctaLabel: "Open Kanban board",
    accentBg: "bg-[#e8f0fe] dark:bg-[#1e2a45]",
    accentText: "text-[#1d4ed8] dark:text-[#93c5fd]",
  },
  {
    serial: "03",
    id: "ai-studio",
    title: "Gemini AI Resume Studio & Builder",
    shortTitle: "AI Resume",
    timeframe: "Phase 3 · Live",
    status: "shipped",
    summary:
      "ATS-ready visual Resume Builder with PDF export and server-side Gemini AI tailoring that sharpens your real bullets without ever fabricating experience.",
    highlights: [
      "Side-by-side diff review with explicit approval",
      "Clean ATS & Modern Minimal PDF export",
      "Untrusted JD isolation & strict Zod validation",
    ],
    ctaHref: "/app/studio",
    ctaLabel: "Open AI resume",
    accentBg: "bg-[#e8e7ff] dark:bg-[#25215c]",
    accentText: "text-[#3b34a4] dark:text-[#c7c4ff]",
  },
  {
    serial: "04",
    id: "next",
    title: "Guided Tour, Interview Prep & Global Roles",
    shortTitle: "Next Up",
    timeframe: "Phase 4 · Up Next",
    status: "up_next",
    summary:
      "Interactive workspace walkthrough, AI mock interview drills grounded in your applications, automated job source ingestion, and global remote roles.",
    highlights: [
      "Interactive first-run guided tour (replayable in Settings)",
      "Role-specific interview prep & follow-up templates",
      "Expanded PH & global remote job aggregators",
    ],
    ctaHref: "/app/feedback",
    ctaLabel: "Vote or suggest a feature",
    accentBg: "bg-[#fef3c7] dark:bg-[#3b2f16]",
    accentText: "text-[#92400e] dark:text-[#fcd34d]",
  },
];

const STATUS_META: Record<
  PhaseStatus,
  { label: string; pillClass: string; dotColor: string }
> = {
  shipped: {
    label: "Shipped",
    pillClass:
      "bg-[#dff3e7] text-[#17643a] dark:bg-[#163322] dark:text-[#86efac]",
    dotColor: "#34a45d",
  },
  in_progress: {
    label: "In Progress",
    pillClass:
      "bg-[#e8e7ff] text-[#3b34a4] dark:bg-[#25215c] dark:text-[#c7c4ff]",
    dotColor: "#3b34a4",
  },
  up_next: {
    label: "Up Next",
    pillClass:
      "bg-[var(--surface-cream)] text-[var(--ink-secondary)]",
    dotColor: "#f2b01e",
  },
};

const FLOW_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.55,
};

function PhaseMiniVisual({ phaseId }: { phaseId: string }) {
  if (phaseId === "foundation") {
    return (
      <div className="rounded-[18px] bg-[var(--surface-cream)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-tight text-[var(--ink-primary)]">
            workslop pass
          </span>
          <span className="rounded-full bg-[#dff3e7] px-2 py-0.5 text-[10px] font-semibold text-[#17643a]">
            ACTIVE
          </span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ink-primary)] text-xs font-bold text-[var(--ink-inverse)]">
            <User className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="space-y-1">
            <div className="h-2.5 w-28 rounded-full bg-[var(--ink-primary)]/80" />
            <div className="h-2 w-20 rounded-full bg-[var(--ink-muted)]/40" />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["Profile 100%", "3D Flip", "RLS Safe"].map((tag) => (
            <span
              key={tag}
              className="rounded-[10px] bg-[var(--surface-elevated)] px-2 py-1.5 text-center font-mono text-[10px] font-semibold text-[var(--ink-secondary)]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (phaseId === "pipeline") {
    return (
      <div className="rounded-[18px] bg-[var(--surface-cream)] p-4">
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
          <KanbanBoard className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Live Kanban Pipeline</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { name: "Applied", dot: "#3b82f6", count: 4 },
            { name: "Interview", dot: "#9333ea", count: 2 },
            { name: "Offer", dot: "#34a45d", count: 1 },
          ].map((col) => (
            <div
              key={col.name}
              className="rounded-[12px] bg-[var(--surface-elevated)] p-2.5"
            >
              <div className="flex items-center justify-between">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: col.dot }}
                />
                <span className="font-mono text-[10px] font-semibold text-[var(--ink-muted)]">
                  {col.count}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                {col.name}
              </p>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--surface-cream)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (phaseId === "ai-studio") {
    return (
      <div className="rounded-[18px] bg-[#3b34a4] p-4 text-white">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <Spark className="h-3.5 w-3.5 text-[#6ab760]" strokeWidth={2} />
            <span>Gemini Truthful Diff</span>
          </span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
            92% match
          </span>
        </div>
        <div className="mt-3 space-y-2 rounded-[12px] bg-white/10 p-2.5 text-[11px]">
          <div className="flex items-center gap-2 text-white/75">
            <Page className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span className="truncate">
              Grounded strictly in your verified projects
            </span>
          </div>
          <div className="h-1.5 w-4/5 rounded-full bg-[#6ab760]" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[18px] bg-[var(--surface-cream)] p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
        <Compass className="h-3.5 w-3.5" strokeWidth={2} />
        <span>Coming Next</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          "Interactive Tour",
          "Mock Interviews",
          "Job Alerts",
          "Global Remote",
        ].map((chip) => (
          <span
            key={chip}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-primary)]"
          >
            <Suitcase className="h-3 w-3 text-[var(--ink-muted)]" strokeWidth={2} />
            <span>{chip}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function RoadmapStepFlow() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(2);

  const shippedCount = ROADMAP_PHASES.filter(
    (p) => p.status === "shipped"
  ).length;
  const completionPct = Math.round(
    (shippedCount / ROADMAP_PHASES.length) * 100
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Editorial Header matching Home & Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            Roadmap
          </h1>
          <p className="max-w-xl text-sm text-[var(--ink-muted)]">
            Follow how workslop is evolving — hover or click any step below to
            explore shipped milestones and what&apos;s coming next.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 self-start rounded-[20px] bg-[var(--surface-cream)] px-4 py-2.5 sm:self-auto">
          <CheckCircle
            className="h-5 w-5 shrink-0 text-[#34a45d]"
            strokeWidth={2}
          />
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              {shippedCount} of {ROADMAP_PHASES.length} phases shipped
            </p>
            <p className="font-mono text-[11px] text-[var(--ink-muted)]">
              {completionPct}% MVP timeline complete
            </p>
          </div>
        </div>
      </div>

      {/* Framer Step-Flow Inspired Interactive 4-Step Deck */}
      <section
        aria-label="Interactive project roadmap"
        className="rounded-[25px] bg-[var(--surface-cream)] p-3.5 sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:h-[460px] lg:flex-row">
          {ROADMAP_PHASES.map((phase, index) => {
            const isActive = index === activeIndex;
            const statusMeta = STATUS_META[phase.status];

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
                className={`relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] bg-[var(--surface-elevated)] p-5 transition-colors ${
                  isActive
                    ? "ring-2 ring-[var(--ink-primary)] lg:flex-[3.2]"
                    : "hover:bg-[var(--surface-elevated)]/90 lg:flex-[1]"
                }`}
              >
                {/* Top Serial Number + Status */}
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`font-mono text-2xl font-bold tracking-[-0.04em] transition-colors sm:text-3xl ${
                      isActive
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-tertiary)]"
                    }`}
                  >
                    {phase.serial}
                  </span>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusMeta.pillClass}`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: statusMeta.dotColor }}
                    />
                    <span>{statusMeta.label}</span>
                  </span>
                </div>

                {/* Expanded Content vs Compact Rail */}
                <AnimatePresence mode="wait" initial={false}>
                  {isActive ? (
                    <motion.div
                      key={`${phase.id}-expanded`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 10 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -6 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.12 }
                          : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="mt-4 flex flex-1 flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div>
                          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                            {phase.timeframe}
                          </p>
                          <h2 className="mt-1 text-xl font-bold leading-snug tracking-[-0.025em] text-[var(--ink-primary)] sm:text-2xl">
                            {phase.title}
                          </h2>
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {phase.summary}
                          </p>
                        </div>

                        <ul className="space-y-1.5">
                          {phase.highlights.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              <CheckCircle
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34a45d]"
                                strokeWidth={2.2}
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-3">
                        <PhaseMiniVisual phaseId={phase.id} />

                        <div className="flex items-center justify-end">
                          <Link
                            href={phase.ctaHref}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
                          >
                            <span>{phase.ctaLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`${phase.id}-compact`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="mt-6 flex flex-col justify-end gap-1.5"
                    >
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                        {phase.timeframe}
                      </p>
                      <h2 className="text-base font-bold leading-snug tracking-[-0.02em] text-[var(--ink-primary)]">
                        {phase.shortTitle}
                      </h2>
                      <p className="line-clamp-2 text-xs text-[var(--ink-muted)]">
                        {phase.summary}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Bottom Progress & Feedback Callout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 rounded-[22px] bg-[var(--surface-cream)] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                BUILD PROGRESS
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Early-career MVP timeline
              </h2>
            </div>
            <span className="font-mono text-2xl font-bold text-[#34a45d]">
              {completionPct}%
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e1e0dc] dark:bg-[#2c2c2e]">
            <motion.div
              initial={prefersReducedMotion ? false : { width: 0 }}
              animate={{ width: `${completionPct}%` }}
              transition={FLOW_SPRING}
              className="h-full rounded-full bg-[#34a45d]"
            />
          </div>

          <p className="text-xs text-[var(--ink-muted)]">
            Every shipped feature is live on your account today — built around
            truthful AI, zero spam, and calm job-search workflows.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-[22px] bg-[#3b34a4] p-6 text-white lg:col-span-5">
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#e3f4e7]">
              SHAPE PHASE 4
            </p>
            <h2 className="text-lg font-semibold tracking-[-0.02em]">
              Missing something you need?
            </h2>
            <p className="text-xs leading-relaxed text-[#e3f4e7]">
              Tell us which feature, job board, or interview tool would help
              your internship search most.
            </p>
          </div>

          <Link
            href="/app/feedback"
            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-[12px] bg-[#0b0c0b] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span>Send a suggestion</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </div>
  );
}
