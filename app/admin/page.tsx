import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ChatBubble,
  DatabaseBackup,
  Group,
  Page,
  ShieldCheck,
  Suitcase,
} from "iconoir-react";
import { requireAdminOrRedirect } from "@/lib/admin/auth";
import { getAdminOverviewStats } from "@/lib/admin/users";

export const metadata: Metadata = {
  title: "Admin Overview · workslop",
  description:
    "workslop administrator console for user management and database backup operations.",
};

function formatDateTime(iso: string | null): string {
  if (!iso) return "Not run yet";
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

async function AdminOverviewContent() {
  await requireAdminOrRedirect();
  const stats = await getAdminOverviewStats();

  const cards = [
    {
      label: "Registered students",
      value: stats.totalUsers,
      sub: `${stats.activeUsers} active · ${stats.suspendedUsers} suspended`,
      icon: Group,
      href: "/admin/users",
    },
    {
      label: "Active job listings",
      value: stats.activeJobsCount,
      sub: "Daily Gemini curated + Redis cached",
      icon: Suitcase,
      href: "/admin/backups",
    },
    {
      label: "Applications & resumes",
      value: stats.totalApplications + stats.totalResumes,
      sub: `${stats.totalApplications} tracked apps · ${stats.totalResumes} resumes`,
      icon: Page,
      href: "/admin/users",
    },
    {
      label: "Database backups",
      value: stats.totalBackups,
      sub: "Monthly full + daily differential",
      icon: DatabaseBackup,
      href: "/admin/backups",
    },
  ];

  return (
    <div className="space-y-6 pt-1">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
          Platform Administration
        </p>
        <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
          Admin overview
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Monitor platform accounts, enforce access controls, and manage
          encrypted database backup archives.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-[22px] bg-[var(--surface-cream)] p-5 transition-colors hover:bg-[var(--surface-stone)]/70"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <ArrowRight
                  className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </div>
              <p className="mt-4 font-mono text-3xl font-bold tracking-[-0.03em] text-[var(--ink-primary)]">
                {card.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                {card.label}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {card.sub}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Two Actionable Panels */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-[22px] bg-[var(--surface-cream)] p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Database backup schedule
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Automated at 2:00 AM PHT daily into private Supabase Storage.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#dff3e7] px-2.5 py-1 text-[11px] font-semibold text-[#17643a]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Protected</span>
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[16px] bg-[var(--surface-elevated)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#3b34a4]">
                Day 1 · Monthly Full
              </p>
              <p className="mt-1.5 font-mono text-xs font-semibold text-[var(--ink-primary)]">
                {formatDateTime(stats.latestFullBackupAt)}
              </p>
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                Complete snapshot of all 11 tables.
              </p>
            </div>
            <div className="rounded-[16px] bg-[var(--surface-elevated)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#17643a]">
                Days 2–31 · Daily Differential
              </p>
              <p className="mt-1.5 font-mono text-xs font-semibold text-[var(--ink-primary)]">
                {formatDateTime(stats.latestDiffBackupAt)}
              </p>
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                All changes since the monthly full baseline.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Link
              href="/admin/backups"
              className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
            >
              <span>Manage backups & downloads</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          </div>
        </section>

        <section className="rounded-[22px] bg-[var(--surface-cream)] p-6">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            User governance
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Search student accounts, review onboarding completion, suspend
            abusive accounts, or remove inactive users.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-[16px] bg-[var(--surface-elevated)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                Onboarded
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink-primary)]">
                {stats.onboardedUsers}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                of {stats.totalUsers} students
              </p>
            </div>
            <div className="rounded-[16px] bg-[var(--surface-elevated)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                Suspended
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink-primary)]">
                {stats.suspendedUsers}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                blocked from signing in
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Link
              href="/admin/users"
              className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
            >
              <span>Open user management</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          </div>
        </section>
      </div>

      {/* User Feedback Summary Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-[22px] bg-[var(--surface-cream)] p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
            <ChatBubble className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              User feedback inbox
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              <strong className="font-mono font-semibold text-[var(--ink-primary)]">
                {stats.totalFeedback}
              </strong>{" "}
              total submissions ·{" "}
              <strong className="font-mono font-semibold text-[#b91c1c] dark:text-[#fca5a5]">
                {stats.bugReportsCount}
              </strong>{" "}
              bug reports
            </p>
          </div>
        </div>

        <Link
          href="/admin/feedback"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
        >
          <span>Review all feedback</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
        </Link>
      </section>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-[22px] bg-[var(--surface-cream)]"
              />
            ))}
          </div>
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
