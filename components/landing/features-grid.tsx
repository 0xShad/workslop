"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  Calendar,
  Check,
  DashboardSpeed,
  KanbanBoard,
  PageEdit,
  Search,
  Spark,
} from "iconoir-react";
import {
  FeatureSection,
  type FeatureSectionItem,
} from "@/components/ui/feature-section";

function VisualFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-full items-center justify-center p-4 sm:p-8">
      {children}
    </div>
  );
}

const WORKSLOP_FEATURES: FeatureSectionItem[] = [
  {
    id: "matching",
    title: "Job Discovery & Matching",
    description:
      "Internships and entry-level roles ranked by your actual skills and projects.",
    icon: <Search aria-hidden strokeWidth={2} />,
    visual: (
      <VisualFrame>
        <div
          className="w-full max-w-sm rounded-2xl bg-[var(--surface-elevated)] p-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex rounded-full bg-[var(--tone-green-pale)] px-2.5 py-0.5 text-xs font-semibold text-[#17643a]">
                94% Fit
              </span>
              <p className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                Frontend Intern (OJT)
              </p>
              <p className="text-sm text-[var(--ink-muted)]">
                BGC, Taguig · Hybrid
              </p>
            </div>
            <span className="rounded-xl bg-[var(--surface-cream)] px-2.5 py-1 font-mono text-sm font-semibold text-[var(--ink-primary)]">
              ₱18k
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {["React", "TypeScript", "Tailwind"].map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-cream)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)]"
              >
                <Check
                  className="h-3 w-3 text-[var(--tone-green)]"
                  strokeWidth={2.2}
                />
                {skill}
              </span>
            ))}
          </div>
        </div>
      </VisualFrame>
    ),
  },
  {
    id: "ai-studio",
    title: "AI Resume Studio",
    description:
      "Tailored wording grounded in your real work—you approve every change.",
    icon: <Spark aria-hidden strokeWidth={2} />,
    visual: (
      <VisualFrame>
        <div
          className="w-full max-w-sm space-y-3 rounded-2xl bg-[var(--surface-elevated)] p-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--accent-primary)]">
              AI Suggestion
            </span>
            <span className="rounded-full bg-[var(--tone-green-pale)] px-2.5 py-0.5 text-xs font-semibold text-[#17643a]">
              Verified real
            </span>
          </div>
          <p className="rounded-xl bg-[var(--surface-cream)] p-3 text-xs text-[var(--ink-muted)] line-through">
            Built a clinic web app using React.
          </p>
          <p className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/35 p-3 text-sm font-medium text-[var(--ink-primary)]">
            Built a React &amp; TypeScript appointment portal backed by
            PostgreSQL for campus visits.
          </p>
        </div>
      </VisualFrame>
    ),
  },
  {
    id: "resume-builder",
    title: "Resume Builder & PDF",
    description:
      "Visual editing with crisp, recruiter-readable PDF export in one click.",
    icon: <PageEdit aria-hidden strokeWidth={2} />,
    visual: (
      <VisualFrame>
        <div
          className="w-full max-w-sm rounded-2xl bg-[var(--surface-elevated)] p-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <div>
              <p className="text-base font-semibold text-[var(--ink-primary)]">
                Mika Santos
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                BS Computer Science · 2026
              </p>
            </div>
            <span className="rounded-full bg-[var(--ink-primary)] px-3 py-1 text-xs font-semibold text-[var(--ink-inverse)]">
              Export PDF
            </span>
          </div>
          <div className="mt-3.5 space-y-2">
            <div className="h-2.5 w-1/3 rounded-full bg-[var(--accent-primary)]/25" />
            <div className="h-2 w-full rounded-full bg-[var(--surface-stone)]" />
            <div className="h-2 w-5/6 rounded-full bg-[var(--surface-stone)]" />
            <div className="pt-2">
              <div className="h-2.5 w-1/4 rounded-full bg-[var(--tone-indigo)]/25" />
              <div className="mt-2 h-2 w-11/12 rounded-full bg-[var(--surface-stone)]" />
            </div>
          </div>
        </div>
      </VisualFrame>
    ),
  },
  {
    id: "tracker",
    title: "Application Tracker",
    description:
      "Every status, interview date, and note—without messy spreadsheets.",
    icon: <KanbanBoard aria-hidden strokeWidth={2} />,
    visual: (
      <VisualFrame>
        <div
          className="w-full max-w-sm space-y-2.5 rounded-2xl bg-[var(--surface-elevated)] p-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          {[
            {
              role: "Frontend Intern · BGC",
              badge: "Interview",
              bg: "var(--accent-soft)",
              ink: "var(--accent-ink)",
            },
            {
              role: "Junior Full-Stack · Makati",
              badge: "Applied",
              bg: "var(--surface-cream)",
              ink: "var(--ink-secondary)",
            },
            {
              role: "Product Intern · Remote",
              badge: "Offer",
              bg: "var(--tone-green-pale)",
              ink: "#17643a",
            },
          ].map((row) => (
            <div
              key={row.role}
              className="flex items-center justify-between rounded-xl bg-[var(--surface-cream)] px-3.5 py-2.5"
            >
              <span className="text-sm font-medium text-[var(--ink-primary)]">
                {row.role}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: row.bg, color: row.ink }}
              >
                {row.badge}
              </span>
            </div>
          ))}
        </div>
      </VisualFrame>
    ),
  },
  {
    id: "dashboard",
    title: "Daily Dashboard",
    description:
      "Start each morning with fresh matches and upcoming interview reminders.",
    icon: <DashboardSpeed aria-hidden strokeWidth={2} />,
    visual: (
      <VisualFrame>
        <div
          className="w-full max-w-sm space-y-3 rounded-2xl bg-[var(--surface-elevated)] p-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[var(--surface-cream)] p-3">
              <p className="text-xs text-[var(--ink-muted)]">New matches</p>
              <p className="mt-0.5 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
                6
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-cream)] p-3">
              <p className="text-xs text-[var(--ink-muted)]">Interviews</p>
              <p className="mt-0.5 font-mono text-2xl font-semibold text-[var(--ink-primary)]">
                2
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-[var(--accent-soft)]/60 px-3.5 py-2.5">
            <Calendar
              className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              strokeWidth={2}
            />
            <span className="text-sm font-medium text-[var(--ink-primary)]">
              Technical chat · Thu 2:00 PM
            </span>
          </div>
        </div>
      </VisualFrame>
    ),
  },
];

export function FeaturesGrid() {
  return (
    <section id="features" className="scroll-mt-24 py-5 sm:py-6">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: "spring", bounce: 0, duration: 0.5 }}
          className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 sm:rounded-[28px] sm:p-10"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <FeatureSection
            eyebrow="Features"
            heading="Everything from search to offer"
            features={WORKSLOP_FEATURES}
            visualClassName="h-72 sm:h-[340px]"
          />
        </motion.div>
      </div>
    </section>
  );
}
