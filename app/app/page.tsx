import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CheckCircle,
  LogOut,
  Spark,
  Suitcase,
  User,
} from "iconoir-react";
import { signOutAction } from "@/lib/auth/actions";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Workspace · workslop",
  description: "Your workslop student job search workspace.",
};

function WorkspaceSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-56 animate-pulse rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-8" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="h-44 animate-pulse rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-44 animate-pulse rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}

async function WorkspaceContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  const { user, profile, experiences } = data;
  const displayName =
    profile.full_name || user.fullNameMeta || user.email?.split("@")[0] || "there";

  return (
    <>
      <section
        className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-8"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
          Workspace
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-3xl">
          Welcome back, {displayName}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[var(--ink-secondary)]">
          Your student profile is the single source of truth for job matching,
          resume building, and application tracking. Keep it accurate and up to
          date.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Onboarding
            </p>
            <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
              {profile.onboarding_completed ? (
                <>
                  <CheckCircle
                    className="h-4 w-4 text-[var(--status-positive)]"
                    strokeWidth={2.2}
                  />
                  <span>Completed</span>
                </>
              ) : (
                <span>In progress</span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Skills listed
            </p>
            <p className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              {profile.skills.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Experiences
            </p>
            <p className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              {experiences.length}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/app/profile"
          className="group rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 transition-colors hover:border-[var(--accent-border)]"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <Suitcase className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
            Student Profile &amp; Experiences
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Edit your education, target roles, skills, internships, projects,
            and student organizations.
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
            <span>Manage profile</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              strokeWidth={2.2}
            />
          </span>
        </Link>

        <Link
          href="/app/onboarding"
          className="group rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 transition-colors hover:border-[var(--accent-border)]"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--tone-green-pale)] text-[var(--status-positive)]">
            <Spark className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
            {profile.onboarding_completed
              ? "Revisit Quick Setup"
              : "Complete Onboarding"}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Walk through the guided 3-step setup for your basics, education,
            and core skills.
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
            <span>
              {profile.onboarding_completed ? "Open wizard" : "Start setup"}
            </span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              strokeWidth={2.2}
            />
          </span>
        </Link>
      </div>
    </>
  );
}

export default function AppHomePage() {
  return (
    <div className="min-h-screen bg-[var(--surface-cream)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-glass)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
          >
            <Image
              src="/logo.png"
              alt="workslop logo"
              width={24}
              height={24}
              className="h-6 w-6 object-contain"
            />
            <span>workslop</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/app/profile"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
            >
              <User className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Profile</span>
            </Link>

            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<WorkspaceSkeleton />}>
          <WorkspaceContent />
        </Suspense>
      </main>
    </div>
  );
}
