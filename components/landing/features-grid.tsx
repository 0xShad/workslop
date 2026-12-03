"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CloudUpload,
  HomeSimple,
  KanbanBoard,
  Page,
  Search,
  ShieldCheck,
  Spark,
  User,
} from "iconoir-react";

interface FeatureScreen {
  id: string;
  label: string;
  route: string;
  title: string;
  description: string;
  screenshot: string;
  icon: typeof HomeSimple;
}

const FEATURE_SCREENS: ReadonlyArray<FeatureScreen> = [
  {
    id: "home",
    label: "Home",
    route: "workslop.app/app",
    title: "Your daily career command center",
    description:
      "See recommended internships, application momentum, and profile readiness at a glance — without clutter.",
    screenshot: "/screenshots/home.png",
    icon: HomeSimple,
  },
  {
    id: "applications",
    label: "Kanban Board",
    route: "workslop.app/app/applications",
    title: "Drag-and-drop application pipeline",
    description:
      "Move roles effortlessly across Saved, Applied, Interview, Offer, and Rejected with reminders and activity logs.",
    screenshot: "/screenshots/applications.png",
    icon: KanbanBoard,
  },
  {
    id: "jobs",
    label: "Find Jobs",
    route: "workslop.app/app/jobs",
    title: "Transparent PH job matching",
    description:
      "Every match score is calculated directly from your real skills and coursework — showing exact matched skills and gaps.",
    screenshot: "/screenshots/jobs.png",
    icon: Search,
  },
  {
    id: "studio",
    label: "AI Resume",
    route: "workslop.app/app/studio",
    title: "Truthful Gemini AI Resume Studio",
    description:
      "Upload your PDF CV to auto-fill your profile, or tailor bullets for any job description with side-by-side approval.",
    screenshot: "/screenshots/studio.png",
    icon: Page,
  },
  {
    id: "profile",
    label: "3D Career Pass",
    route: "workslop.app/app/profile",
    title: "Interactive 3D Career Pass & skills",
    description:
      "Showcase your verified student identity, flip your 3D lanyard pass, and track your 4-week application heatmap.",
    screenshot: "/screenshots/profile.png",
    icon: User,
  },
];

const TAB_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

export function FeaturesGrid() {
  const prefersReducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(FEATURE_SCREENS[0].id);
  const [missingMap, setMissingMap] = useState<Record<string, boolean>>({});

  const activeScreen =
    FEATURE_SCREENS.find((item) => item.id === activeId) ?? FEATURE_SCREENS[0];
  const isMissing = Boolean(missingMap[activeScreen.id]);

  return (
    <section id="features" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-[1200px] space-y-10">
        {/* Section Heading */}
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            PRODUCT TOUR
          </p>
          <h2 className="text-3xl font-bold leading-[1.1] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-4xl">
            Every screen built to feel calm, fast, and truthful.
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
            Switch between the real workspaces inside workslop — captured
            directly from the live app with Playwright.
          </p>
        </div>

        {/* Interactive 5-Screen Screenshot Showcase */}
        <div className="rounded-[26px] bg-[var(--surface-cream)] p-4 sm:p-6">
          {/* Segmented Tab Bar */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="workslop screens"
              className="flex flex-wrap gap-1.5 rounded-[20px] bg-[var(--surface-elevated)] p-1.5"
            >
              {FEATURE_SCREENS.map((screen) => {
                const Icon = screen.icon;
                const active = screen.id === activeScreen.id;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveId(screen.id)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "text-[var(--ink-inverse)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="landing-feature-tab"
                        transition={
                          prefersReducedMotion ? { duration: 0 } : TAB_SPRING
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-[var(--ink-primary)]"
                      />
                    ) : null}
                    <Icon
                      className="relative z-10 h-3.5 w-3.5"
                      strokeWidth={2}
                    />
                    <span className="relative z-10">{screen.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="max-w-md lg:text-right">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                {activeScreen.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {activeScreen.description}
              </p>
            </div>
          </div>

          {/* Real Playwright Screenshot Frame */}
          <div className="mt-5 overflow-hidden rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
              </div>
              <span className="rounded-full bg-[var(--surface-cream)] px-3 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                {activeScreen.route}
              </span>
              <span className="w-10" aria-hidden="true" />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeScreen.id}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                {!isMissing ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={activeScreen.screenshot}
                    alt={`${activeScreen.title} screenshot`}
                    onError={() =>
                      setMissingMap((prev) => ({
                        ...prev,
                        [activeScreen.id]: true,
                      }))
                    }
                    className="block aspect-[16/10] w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex aspect-[16/10] flex-col items-center justify-center gap-3 bg-[var(--surface-canvas)] p-8 text-center">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-cream)] text-[var(--ink-primary)]">
                      <activeScreen.icon className="h-6 w-6" strokeWidth={1.9} />
                    </span>
                    <div className="max-w-md space-y-1">
                      <p className="text-base font-semibold text-[var(--ink-primary)]">
                        {activeScreen.title}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                        {activeScreen.description}
                      </p>
                    </div>
                    <code className="mt-1 rounded-full bg-[var(--surface-cream)] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                      npm run capture:screenshots
                    </code>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* 3-Card Minimal Warm Cream Pillars */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Truthful AI Guarantee",
              body: "Gemini sharpens your phrasing strictly from your real education, coursework, and projects — never fabricating experience.",
            },
            {
              icon: CloudUpload,
              title: "1-Click PDF CV Auto-Fill",
              body: "Upload your existing PDF CV to automatically extract your skills, education, and experiences into your profile and resume.",
            },
            {
              icon: Spark,
              title: "Private by Default",
              body: "Protected by Supabase Row Level Security. Your resumes, notes, and applications belong only to you.",
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex flex-col justify-between gap-4 rounded-[22px] bg-[var(--surface-cream)] p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
                  <Icon className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                    {pillar.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
