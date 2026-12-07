"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  Code,
  DesignPencil,
  Globe,
  HeadsetHelp,
  Megaphone,
  Page,
  StatsUpSquare,
  Suitcase,
} from "iconoir-react";
import type {
  ApplicationStatsSummary,
  ProfileReadinessSummary,
} from "@/lib/dashboard/readiness";
import type { UpcomingReminderItem } from "@/lib/applications/schemas";
import type { DailyGoalItem } from "@/lib/dashboard/daily-goals";
import type { DashboardJobCategoriesSummary } from "@/lib/jobs/queries";

export interface DashboardViewProps {
  greetingName: string;
  careerStageLabel: string | null;
  profileLocation: string;
  profileSkills: string[];
  readiness: ProfileReadinessSummary;
  applicationStats: ApplicationStatsSummary;
  totalApplications: number;
  sentThisWeek: number;
  upcomingReminders: UpcomingReminderItem[];
  homeMetrics: DashboardJobCategoriesSummary;
  dailyGoals: DailyGoalItem[];
  todayDateKey: string;
}

const CARD_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.38,
};

function formatReminderShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Upcoming";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function DashboardView({
  greetingName,
  careerStageLabel,
  profileLocation,
  profileSkills,
  readiness,
  applicationStats,
  totalApplications,
  sentThisWeek,
  upcomingReminders,
  homeMetrics,
  dailyGoals,
  todayDateKey,
}: DashboardViewProps) {
  const prefersReducedMotion = useReducedMotion();

  // Compute greeting & date on client after mount to stay Next.js 16 Cache-Components safe
  const [dateLine, setDateLine] = useState<string>("");
  const [salutation, setSalutation] = useState<string>("Welcome back");

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    const nextSalutation =
      hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
    const formatted = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(now);
    const frame = requestAnimationFrame(() => {
      setSalutation(nextSalutation);
      setDateLine(formatted);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const goalsStorageKey = `workslop-daily-goals:${todayDateKey}`;
  const [goalOverrides, setGoalOverrides] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(goalsStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, boolean>;
      if (parsed && typeof parsed === "object") {
        const frame = requestAnimationFrame(() => setGoalOverrides(parsed));
        return () => cancelAnimationFrame(frame);
      }
    } catch {
      // Ignore storage errors
    }
  }, [goalsStorageKey]);

  const isGoalDone = (goal: DailyGoalItem): boolean =>
    goal.id in goalOverrides ? Boolean(goalOverrides[goal.id]) : goal.autoCompleted;

  const toggleDailyGoal = (goal: DailyGoalItem) => {
    const nextValue = !isGoalDone(goal);
    setGoalOverrides((prev) => {
      const next = { ...prev, [goal.id]: nextValue };
      try {
        window.localStorage.setItem(goalsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const completedGoalsCount = dailyGoals.filter(isGoalDone).length;

  const nextReminder = upcomingReminders[0] ?? null;

  const categories = [
    {
      id: "technology",
      label: "Technology",
      count: homeMetrics.categoryCounts.technology,
      href: "/app/jobs?q=developer",
      icon: Code,
      iconColor: "#3b82f6",
    },
    {
      id: "design",
      label: "Design",
      count: homeMetrics.categoryCounts.design,
      href: "/app/jobs?q=design",
      icon: DesignPencil,
      iconColor: "#f97316",
    },
    {
      id: "marketing",
      label: "Marketing",
      count: homeMetrics.categoryCounts.marketing,
      href: "/app/jobs?q=marketing",
      icon: Megaphone,
      iconColor: "#ef4444",
    },
    {
      id: "business",
      label: "Business",
      count: homeMetrics.categoryCounts.business,
      href: "/app/jobs?q=analyst",
      icon: Suitcase,
      iconColor: "#eab308",
    },
    {
      id: "data",
      label: "Data & analytics",
      count: homeMetrics.categoryCounts.data,
      href: "/app/jobs?q=data",
      icon: StatsUpSquare,
      iconColor: "#22c55e",
    },
    {
      id: "support",
      label: "Customer care",
      count: homeMetrics.categoryCounts.support,
      href: "/app/jobs?q=support",
      icon: HeadsetHelp,
      iconColor: "#a855f7",
    },
    {
      id: "remote",
      label: "Remote jobs",
      count: homeMetrics.categoryCounts.remote,
      href: "/app/jobs?workMode=remote",
      icon: Globe,
      iconColor: "#16a34a",
    },
  ] as const;

  const visibleSkills = profileSkills.slice(0, 6);
  const preferenceLine = `Open to ${
    careerStageLabel ? careerStageLabel.toLowerCase() : "internships"
  } · ${profileLocation.trim() || "Metro Manila & remote"}`;

  return (
    <div className="space-y-5 pb-10">
      {/* Welcome header (matches Figma Welcome frame 2:6) */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={CARD_SPRING}
        className="space-y-1 pt-1"
      >
        <p className="min-h-[20px] text-[14px] font-medium text-[var(--ink-muted)]">
          {dateLine || "\u00A0"}
        </p>
        <h1 className="text-3xl leading-[1.15] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[44px] lg:text-[48px]">
          <span className="font-normal">{salutation}, </span>
          <span className="font-bold">{greetingName}!</span>
        </h1>
      </motion.section>

      {/* Row 1: Career Spotlight (matches Figma 2:7 — #3b34a4 hero + 308px Resume readiness) */}
      <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_308px]">
        {/* Left: AI Job Matches Hero Card */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...CARD_SPRING, delay: 0.04 }}
          className="flex min-h-[280px] flex-col justify-between gap-4 rounded-[22px] bg-[#3b34a4] px-5 py-[18px] text-white"
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h2 className="text-2xl font-bold leading-[1.2] tracking-[-0.025em] text-white sm:text-[29px]">
                  Your next chapter starts here.
                </h2>
                <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#e3f4e7]">
                  AI PICKS &nbsp;·&nbsp; {homeMetrics.totalActiveJobs} ACTIVE
                  MATCHES &nbsp;·&nbsp; PHILIPPINES
                </p>
              </div>

              {/* 4-point spark star matching Figma 2:83 */}
              <svg
                aria-hidden="true"
                width="54"
                height="54"
                viewBox="0 0 54 54"
                fill="none"
                className="hidden h-[54px] w-[54px] shrink-0 sm:block"
              >
                <path
                  d="M27 5L31.8 22.2L49 27L31.8 31.8L27 49L22.2 31.8L5 27L22.2 22.2L27 5Z"
                  stroke="rgba(255,255,255,0.88)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <p className="max-w-lg text-[15px] font-medium leading-[1.4] text-[#eaf6ed] sm:text-[16px]">
              Discover internships and entry-level roles that fit your skills,
              interests, and where you want to go.
            </p>

            {/* 4 green filter pills matching Figma #6ab760 */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[
                { label: "Internships", href: "/app/jobs?type=internship_ojt" },
                { label: "Fresh graduate", href: "/app/jobs?type=fresh_grad" },
                {
                  label: "No experience",
                  href: "/app/jobs?type=internship_ojt",
                },
                {
                  label: "Remote-friendly",
                  href: "/app/jobs?workMode=remote",
                },
              ].map((pill) => (
                <Link
                  key={pill.label}
                  href={pill.href}
                  className="rounded-[20px] bg-[#6ab760] px-[11px] py-[6px] text-[11px] font-semibold text-white transition-colors hover:bg-[#5ca852]"
                >
                  {pill.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 pt-2 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white">
                <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>Matched to your profile</span>
              </div>
              <p className="text-[11px] text-[#e3f4e7]">
                A little progress today. A big step tomorrow.
              </p>
            </div>

            <Link
              href="/app/jobs"
              className="inline-flex w-full items-center justify-center gap-3 rounded-[12px] bg-[#0b0c0b] px-[18px] py-[14px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 sm:w-auto"
            >
              <span>Explore my matches</span>
              <ArrowRight className="h-5 w-5" strokeWidth={2} />
            </Link>
          </div>
        </motion.div>

        {/* Right: Resume Readiness Card (matches Figma 2:106) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...CARD_SPRING, delay: 0.08 }}
          className="flex flex-col justify-between gap-3 rounded-[22px] bg-[var(--surface-cream)] px-5 py-[18px]"
        >
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <Page
                className="h-6 w-6 shrink-0 text-[#3b82f6]"
                strokeWidth={1.8}
              />
              <div className="min-w-0">
                <p className="text-[9px] font-medium uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                  YOUR CAREER TOOLKIT
                </p>
                <p className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                  Make your resume stand out
                </p>
              </div>
            </div>

            {/* Progress track + green fill (#34a45d) */}
            <div
              role="progressbar"
              aria-valuenow={readiness.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completion"
              className="h-[5px] w-full overflow-hidden rounded-[4px] bg-[#e1e0dc] dark:bg-[var(--surface-stone)]"
            >
              <motion.div
                initial={prefersReducedMotion ? false : { width: 0 }}
                animate={{ width: `${Math.max(readiness.percentage, 8)}%` }}
                transition={{ type: "spring", bounce: 0, duration: 0.65 }}
                className="h-full rounded-[4px] bg-[#34a45d]"
              />
            </div>

            <p className="text-[12px] text-[var(--ink-muted)]">
              Profile {readiness.percentage}% complete ·{" "}
              <Link
                href="/app/profile"
                className="font-medium text-[var(--ink-primary)] underline-offset-4 hover:underline"
              >
                {readiness.percentage >= 100 ? "Looking sharp" : "Let’s finish it"}
              </Link>
            </p>

            <div className="rounded-[20px] bg-[var(--surface-elevated)] px-3.5 py-3">
              <p className="text-[12px] font-semibold text-[var(--ink-primary)]">
                Turn your experience into strengths
              </p>
              <p className="mt-1 text-[11px] leading-[1.4] text-[var(--ink-muted)]">
                Add projects and let AI help you tell your story. No work
                experience needed.
              </p>
            </div>
          </div>

          <Link
            href="/app/resumes"
            className="inline-flex w-full items-center justify-center rounded-[12px] bg-[#0b0c0b] px-[18px] py-[14px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
          >
            Build my AI resume
          </Link>
        </motion.div>
      </section>

      {/* Row 2: Find your kind of work (matches Figma 2:8 — 7 category tiles) */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...CARD_SPRING, delay: 0.12 }}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[21px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[23px]">
            Find your kind of work
          </h2>
          <p className="text-[12px] text-[var(--ink-muted)]">
            Big possibilities. No experience required.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.id}
                href={cat.href}
                className="group flex flex-col items-start gap-1.5 rounded-[20px] bg-[var(--surface-cream)] pb-3 pl-3.5 pr-2.5 pt-4 transition-all hover:-translate-y-0.5 hover:bg-[var(--surface-stone)]/70"
              >
                <Icon
                  className="h-[22px] w-[22px] shrink-0"
                  style={{ color: cat.iconColor }}
                  strokeWidth={1.8}
                />
                <span className="text-[12px] font-semibold text-[var(--ink-primary)]">
                  {cat.label}
                </span>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {cat.count} {cat.count === 1 ? "role" : "roles"}
                </span>
              </Link>
            );
          })}
        </div>
      </motion.section>

      {/* Row 3: Your application journey (matches Figma 2:9 — 4-column metric bar) */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...CARD_SPRING, delay: 0.16 }}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[21px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[23px]">
            Your application journey
          </h2>
          <p className="text-[12px] text-[var(--ink-muted)]">
            Small steps, real momentum
          </p>
        </div>

        <div className="grid grid-cols-2 gap-y-4 rounded-[22px] bg-[var(--surface-cream)] py-4 lg:grid-cols-4 lg:gap-y-0">
          <Link
            href="/app/applications"
            className="flex flex-col gap-1 border-r border-[#ddddd7] pl-5 pr-4 transition-opacity hover:opacity-80 dark:border-[var(--border-hairline)]"
          >
            <span className="text-[9px] font-medium uppercase tracking-[1.08px] text-[var(--ink-muted)]">
              APPLICATIONS
            </span>
            <span className="text-[23px] font-semibold leading-[1.2] text-[var(--ink-primary)]">
              {totalApplications}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              {sentThisWeek} sent this week
            </span>
          </Link>

          <Link
            href="/app/applications"
            className="flex flex-col gap-1 pl-5 pr-4 transition-opacity hover:opacity-80 lg:border-r lg:border-[#ddddd7] dark:lg:border-[var(--border-hairline)]"
          >
            <span className="text-[9px] font-medium uppercase tracking-[1.08px] text-[var(--ink-muted)]">
              IN REVIEW
            </span>
            <span className="text-[23px] font-semibold leading-[1.2] text-[var(--ink-primary)]">
              {applicationStats.applied}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              Your next chapter is in motion
            </span>
          </Link>

          <Link
            href={
              nextReminder
                ? `/app/applications?selected=${nextReminder.id}`
                : "/app/applications"
            }
            className="flex flex-col gap-1 border-r border-[#ddddd7] pl-5 pr-4 transition-opacity hover:opacity-80 dark:border-[var(--border-hairline)]"
          >
            <span className="text-[9px] font-medium uppercase tracking-[1.08px] text-[var(--ink-muted)]">
              INTERVIEWS
            </span>
            <span className="text-[23px] font-semibold leading-[1.2] text-[var(--ink-primary)]">
              {applicationStats.interview}
            </span>
            <span className="truncate text-[11px] text-[var(--ink-muted)]">
              {nextReminder
                ? `Next: ${formatReminderShort(nextReminder.nextReminderAt)}`
                : "Ready for your first call"}
            </span>
          </Link>

          <Link
            href="/app/jobs?saved=1"
            className="flex flex-col gap-1 pl-5 pr-4 transition-opacity hover:opacity-80"
          >
            <span className="text-[9px] font-medium uppercase tracking-[1.08px] text-[var(--ink-muted)]">
              SAVED JOBS
            </span>
            <span className="text-[23px] font-semibold leading-[1.2] text-[var(--ink-primary)]">
              {homeMetrics.savedJobsCount}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              Ready when you are
            </span>
          </Link>
        </div>
      </motion.section>

      {/* Row 4: Next steps — Today's goals + Your career profile (matches Figma 2:10) */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...CARD_SPRING, delay: 0.2 }}
        className="grid grid-cols-1 gap-4 lg:grid-cols-[424px_minmax(0,1fr)]"
      >
        {/* Left: Today's goals */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[21px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[23px]">
              Today&apos;s goals
            </h2>
            <span className="rounded-full bg-[var(--surface-cream)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
              {completedGoalsCount}/{dailyGoals.length} done
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-2.5 rounded-[20px] bg-[var(--surface-cream)] px-[18px] py-[14px]">
            {dailyGoals.map((goal) => {
              const done = isGoalDone(goal);
              return (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => toggleDailyGoal(goal)}
                    aria-pressed={done}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] transition-colors ${
                        done
                          ? "bg-[#34a45d] text-white"
                          : "bg-[var(--surface-elevated)]"
                      }`}
                    >
                      {done ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      ) : null}
                    </span>
                    <span
                      className={`truncate text-[12px] transition-colors ${
                        done
                          ? "text-[var(--ink-muted)] line-through"
                          : "text-[var(--ink-primary)]"
                      }`}
                    >
                      {goal.label}
                    </span>
                  </button>

                  <Link
                    href={goal.href}
                    aria-label={`Open ${goal.label}`}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
                  >
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Your career profile */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[21px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[23px]">
              Your career profile
            </h2>
            <Link
              href="/app/profile"
              className="text-[12px] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              Edit profile
            </Link>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-2.5 rounded-[20px] bg-[var(--surface-cream)] px-[18px] py-[14px]">
            <div className="flex flex-wrap items-center gap-1.5">
              {visibleSkills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-[16px] bg-[var(--surface-elevated)] px-2.5 py-[5px] text-[11px] font-medium text-[var(--ink-primary)]"
                >
                  {skill}
                </span>
              ))}
              <Link
                href="/app/profile#skills"
                className="rounded-[16px] bg-[var(--surface-elevated)] px-2.5 py-[5px] text-[11px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                + Add skill
              </Link>
            </div>

            <p className="text-[11px] text-[var(--ink-muted)]">
              {preferenceLine}
            </p>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
