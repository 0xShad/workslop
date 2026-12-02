"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle,
  Circle,
  Compass,
  KanbanBoard,
  MapPin,
  Page,
  Plus,
  Spark,
} from "iconoir-react";
import {
  APPLICATION_STATUS_META,
  type UpcomingReminderItem,
} from "@/lib/applications/schemas";
import { formatReminderDateTime } from "@/components/applications/date-utils";
import {
  formatEmploymentTypeLabel,
  formatWorkModeLabel,
  type RecommendedJobItem,
} from "@/lib/jobs/schemas";
import { MatchScoreBadge } from "@/components/jobs/match-score-badge";
import type {
  ApplicationStatsSummary,
  ProfileReadinessSummary,
} from "@/lib/dashboard/readiness";

interface DashboardViewProps {
  greetingName: string;
  careerStageLabel: string;
  onboardingCompleted: boolean;
  readiness: ProfileReadinessSummary;
  applicationStats: ApplicationStatsSummary;
  upcomingReminders?: UpcomingReminderItem[];
  recommendedJobs?: RecommendedJobItem[];
  skillsCount: number;
  experiencesCount: number;
}

const CARD_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.42,
};

const PROGRESS_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.56,
};

const QUICK_ACTIONS = [
  {
    href: "/app/applications",
    title: "Add Application",
    description: "Log a role you saved or applied to and track every stage.",
    cta: "Open tracker",
    icon: Plus,
    toneBg: "bg-[var(--accent-soft)]",
    toneText: "text-[var(--accent-primary)]",
  },
  {
    href: "/app/resumes",
    title: "Edit Resume",
    description: "Build a clean, truthful resume directly from your profile.",
    cta: "Open builder",
    icon: Page,
    toneBg: "bg-[var(--tone-purple-pale)]",
    toneText: "text-[var(--tone-purple)]",
  },
  {
    href: "/app/jobs",
    title: "Explore Jobs",
    description: "Browse internships and entry-level roles matched to your skills.",
    cta: "Browse roles",
    icon: Compass,
    toneBg: "bg-[var(--tone-green-pale)]",
    toneText: "text-[var(--status-positive)]",
  },
] as const;

export function DashboardView({
  greetingName,
  careerStageLabel,
  onboardingCompleted,
  readiness,
  applicationStats,
  upcomingReminders = [],
  recommendedJobs = [],
  skillsCount,
  experiencesCount,
}: DashboardViewProps) {
  const prefersReducedMotion = useReducedMotion();

  const statTiles = [
    {
      label: "Saved",
      value: applicationStats.saved,
      toneBg: "bg-[var(--surface-cream)]",
      dotClass: "bg-[var(--ink-muted)]",
    },
    {
      label: "Applied",
      value: applicationStats.applied,
      toneBg: "bg-[var(--accent-soft)]/50",
      dotClass: "bg-[var(--accent-primary)]",
    },
    {
      label: "Interview",
      value: applicationStats.interview,
      toneBg: "bg-[var(--tone-purple-pale)]/60",
      dotClass: "bg-[var(--tone-purple)]",
    },
    {
      label: "Offer",
      value: applicationStats.offer,
      toneBg: "bg-[var(--tone-green-pale)]/60",
      dotClass: "bg-[var(--status-positive)]",
    },
  ] as const;

  const cardMotion = (delay: number) =>
    prefersReducedMotion
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.16 },
        }
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { ...CARD_SPRING, delay },
        };

  return (
    <div className="space-y-6">
      {/* Greeting Header Card */}
      <motion.section
        {...cardMotion(0)}
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-7"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)]">
            <Spark className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={2} />
            <span>{careerStageLabel}</span>
          </span>

          {!onboardingCompleted ? (
            <Link
              href="/app/onboarding"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
            >
              <span>Complete quick setup</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-3xl">
              Welcome back, {greetingName}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)]">
              Here is your job search overview. Keep your profile sharp so job
              matching, resumes, and application tracking stay grounded in your
              real work.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs text-[var(--ink-muted)]">
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1.5 font-semibold text-[var(--ink-secondary)]">
              {skillsCount} {skillsCount === 1 ? "skill" : "skills"}
            </span>
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1.5 font-semibold text-[var(--ink-secondary)]">
              {experiencesCount} {experiencesCount === 1 ? "experience" : "experiences"}
            </span>
          </div>
        </div>
      </motion.section>

      {/* Main Grid: Profile Readiness + Application Stats & Reminders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Readiness Card */}
        <motion.section
          {...cardMotion(0.05)}
          aria-labelledby="profile-readiness-heading"
          className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 lg:col-span-7"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                Profile Readiness
              </p>
              <h2
                id="profile-readiness-heading"
                className="mt-1 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
              >
                {readiness.statusLabel}
              </h2>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                {readiness.percentage}%
              </span>
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                ({readiness.completedCount}/{readiness.totalCount})
              </span>
            </div>
          </div>

          {/* Animated Cobalt Progress Bar */}
          <div
            role="progressbar"
            aria-valuenow={readiness.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile readiness progress"
            className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-cream)]"
          >
            <motion.div
              initial={{ width: prefersReducedMotion ? `${readiness.percentage}%` : "0%" }}
              animate={{ width: `${readiness.percentage}%` }}
              transition={
                prefersReducedMotion ? { duration: 0.14 } : PROGRESS_SPRING
              }
              className="h-full rounded-full bg-[var(--accent-primary)]"
            />
          </div>

          <ul className="mt-5 space-y-2.5">
            {readiness.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 py-3 transition-colors hover:border-[var(--accent-border)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.completed ? (
                      <CheckCircle
                        className="h-5 w-5 shrink-0 text-[var(--status-positive)]"
                        strokeWidth={2.2}
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 shrink-0 text-[var(--ink-tertiary)]"
                        strokeWidth={1.8}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {item.label}
                      </p>
                      <p className="truncate text-xs text-[var(--ink-muted)]">
                        {item.detail}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                    <span>{item.ctaLabel}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      strokeWidth={2.2}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* Right Column: Application Stats + Upcoming Reminders */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Application Stats Summary */}
          <motion.section
            {...cardMotion(0.1)}
            aria-labelledby="application-stats-heading"
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                  Pipeline
                </p>
                <h2
                  id="application-stats-heading"
                  className="mt-1 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
                >
                  Application Stats
                </h2>
              </div>
              <Link
                href="/app/applications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {statTiles.map((tile) => (
                <div
                  key={tile.label}
                  className={`rounded-2xl border border-[var(--border-hairline)] p-3.5 ${tile.toneBg}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${tile.dotClass}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      {tile.label}
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    {tile.value}
                  </p>
                </div>
              ))}
            </div>

            {applicationStats.total === 0 ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-cream)] px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs text-[var(--ink-secondary)]">
                  <KanbanBoard
                    className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                    strokeWidth={2}
                  />
                  <span>No applications tracked yet.</span>
                </div>
                <Link
                  href="/app/applications"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>Start tracking</span>
                  <ArrowRight className="h-3 w-3" strokeWidth={2.2} />
                </Link>
              </div>
            ) : null}
          </motion.section>

          {/* Upcoming Reminders */}
          <motion.section
            {...cardMotion(0.15)}
            aria-labelledby="reminders-heading"
            className="flex-1 rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                  Schedule
                </p>
                <h2
                  id="reminders-heading"
                  className="mt-1 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
                >
                  Upcoming Reminders
                </h2>
              </div>
              <Calendar
                className="h-5 w-5 text-[var(--ink-muted)]"
                strokeWidth={1.8}
              />
            </div>

            {upcomingReminders.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  All clear for now
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  Upcoming interviews and follow-up nudges from your Application
                  Tracker will automatically appear here.
                </p>
                <Link
                  href="/app/applications"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>Go to Applications</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <ul className="space-y-2">
                  {upcomingReminders.map((reminder) => {
                    const statusMeta = APPLICATION_STATUS_META[reminder.status];
                    return (
                      <li key={reminder.id}>
                        <Link
                          href={`/app/applications?selected=${encodeURIComponent(reminder.id)}`}
                          className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3.5 py-3 transition-colors hover:border-[var(--accent-border)]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                              {reminder.roleTitle}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                              <span className="truncate font-medium text-[var(--ink-secondary)]">
                                {reminder.company}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                                />
                                <span>{statusMeta.shortLabel}</span>
                              </span>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                              reminder.isOverdue
                                ? "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
                                : "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                            }`}
                          >
                            <Bell className="h-3 w-3" strokeWidth={2.2} />
                            <span>
                              {reminder.isOverdue ? "Overdue · " : ""}
                              {formatReminderDateTime(reminder.nextReminderAt)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <Link
                  href="/app/applications"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>Manage reminders in Applications</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Link>
              </div>
            )}
          </motion.section>
        </div>
      </div>

      {/* Top Matched Roles */}
      <motion.section
        {...cardMotion(0.18)}
        aria-labelledby="recommended-jobs-heading"
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              Job Matching
            </p>
            <h2
              id="recommended-jobs-heading"
              className="mt-1 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
            >
              Top Matched Roles for You
            </h2>
          </div>
          <Link
            href="/app/jobs"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            <span>Explore all jobs</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </Link>
        </div>

        {recommendedJobs.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              No active listings loaded yet
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Visit Job Discovery to browse Philippine internships and
              fresh-grad roles matched to your profile.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {recommendedJobs.map((job) => (
              <Link
                key={job.id}
                href={`/app/jobs?selected=${encodeURIComponent(job.id)}`}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4 transition-colors hover:border-[var(--accent-border)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <MatchScoreBadge score={job.score} />
                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      {formatWorkModeLabel(job.workMode)} ·{" "}
                      {formatEmploymentTypeLabel(job.employmentType)}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-semibold leading-snug tracking-[-0.015em] text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                    {job.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs font-medium text-[var(--ink-secondary)]">
                    {job.company}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                    <MapPin className="h-3 w-3 shrink-0" strokeWidth={2} />
                    <span className="truncate">{job.location}</span>
                  </p>

                  {job.matchedSkills.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {job.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-positive)]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                      {job.primaryReason}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                  <span className="truncate font-semibold text-[var(--ink-primary)]">
                    {job.salaryRange || "View details"}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--accent-primary)]">
                    <span>Inspect</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      strokeWidth={2.2}
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </motion.section>

      {/* Quick Actions */}
      <motion.section
        {...cardMotion(0.22)}
        aria-labelledby="quick-actions-heading"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="quick-actions-heading"
            className="text-sm font-semibold tracking-[-0.015em] text-[var(--ink-secondary)]"
          >
            Quick Actions
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex flex-col justify-between rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 transition-colors hover:border-[var(--accent-border)]"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div>
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${action.toneBg} ${action.toneText}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {action.description}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                  <span>{action.cta}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={2.2}
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
