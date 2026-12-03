"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  DashboardSpeed,
  KanbanBoard,
  Search,
  Spark,
  User,
} from "iconoir-react";
import {
  FeatureSection,
  type FeatureSectionItem,
} from "@/components/ui/feature-section";

interface ScreenshotVisualProps {
  src: string;
  alt: string;
  routeLabel: string;
}

function ScreenshotVisual({ src, alt, routeLabel }: ScreenshotVisualProps) {
  const [missing, setMissing] = useState(false);

  return (
    <div className="flex size-full items-center justify-center p-3 sm:p-5">
      <div
        className="flex size-full flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)]"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3 py-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
          </div>
          <span className="rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)]">
            {routeLabel}
          </span>
          <span className="w-8" aria-hidden="true" />
        </div>

        <div className="relative flex-1 overflow-hidden bg-[var(--surface-canvas)]">
          {!missing ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={src}
              alt={alt}
              onError={() => setMissing(true)}
              className="size-full object-cover object-top"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                {alt}
              </p>
              <code className="rounded-full bg-[var(--surface-cream)] px-3 py-1 font-mono text-[10px] text-[var(--ink-muted)]">
                npm run capture:screenshots
              </code>
            </div>
          )}
        </div>
      </div>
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
      <ScreenshotVisual
        src="/screenshots/jobs.png"
        alt="Job Discovery & Matching screen"
        routeLabel="workslop.app/app/jobs"
      />
    ),
  },
  {
    id: "ai-studio",
    title: "AI Resume Studio",
    description:
      "Upload your PDF CV or tailor wording grounded in your real work—you approve every change.",
    icon: <Spark aria-hidden strokeWidth={2} />,
    visual: (
      <ScreenshotVisual
        src="/screenshots/studio.png"
        alt="AI Resume Studio screen"
        routeLabel="workslop.app/app/studio"
      />
    ),
  },
  {
    id: "profile-pass",
    title: "3D Career Pass & Profile",
    description:
      "Interactive 3D lanyard pass, self-assessed career skills, and 4-week activity heatmap.",
    icon: <User aria-hidden strokeWidth={2} />,
    visual: (
      <ScreenshotVisual
        src="/screenshots/profile.png"
        alt="Profile & 3D Career Pass screen"
        routeLabel="workslop.app/app/profile"
      />
    ),
  },
  {
    id: "tracker",
    title: "Application Kanban Board",
    description:
      "Drag and drop every application across stages with interview reminders and notes.",
    icon: <KanbanBoard aria-hidden strokeWidth={2} />,
    visual: (
      <ScreenshotVisual
        src="/screenshots/applications.png"
        alt="Applications Kanban Board screen"
        routeLabel="workslop.app/app/applications"
      />
    ),
  },
  {
    id: "dashboard",
    title: "Daily Dashboard",
    description:
      "Start each morning with fresh matches, pipeline counts, and profile readiness.",
    icon: <DashboardSpeed aria-hidden strokeWidth={2} />,
    visual: (
      <ScreenshotVisual
        src="/screenshots/home.png"
        alt="Home Dashboard screen"
        routeLabel="workslop.app/app"
      />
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
            visualClassName="h-72 sm:h-[380px]"
          />
        </motion.div>
      </div>
    </section>
  );
}
