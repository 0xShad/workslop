"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle,
  Compass,
  LogOut,
  Settings,
  Spark,
  Suitcase,
  User,
} from "iconoir-react";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { signOutAction } from "@/lib/auth/actions";
import type { ProfileReadinessSummary } from "@/lib/dashboard/readiness";
import type {
  ExperienceRecord,
  ProfileRecord,
} from "@/lib/profile/schemas";

type SettingsTabId = "profile" | "preferences";

const SETTINGS_TABS: ReadonlyArray<{
  id: SettingsTabId;
  label: string;
  icon: typeof User;
}> = [
  { id: "profile", label: "Profile & Experience", icon: User },
  { id: "preferences", label: "Preferences & Account", icon: Settings },
];

const TAB_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

export interface SettingsWorkspaceProps {
  profile: ProfileRecord;
  experiences: ExperienceRecord[];
  email: string;
  readiness: ProfileReadinessSummary;
}

export function SettingsWorkspace({
  profile,
  experiences,
  email,
  readiness,
}: SettingsWorkspaceProps) {
  const prefersReducedMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const initialTab: SettingsTabId =
    searchParams.get("tab") === "preferences" ? "preferences" : "profile";
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [tourToast, setTourToast] = useState<string | null>(null);

  useEffect(() => {
    if (!tourToast) return;
    const timer = window.setTimeout(() => setTourToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [tourToast]);

  function handleShowTourAgain() {
    try {
      window.localStorage.setItem("workslop_show_tour", "1");
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    setTourToast("Guided tour queued — coming soon!");
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Floating feedback toast */}
      <AnimatePresence>
        {tourToast ? (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={TAB_SPRING}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)] shadow-lg"
          >
            <CheckCircle className="h-4 w-4 text-[#4cd07d]" strokeWidth={2.2} />
            <span>{tourToast}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {/* Page Header matching Figma Home & Profile editorial typography */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/app/profile"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Back to profile</span>
          </Link>
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            Settings
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Manage your career profile, real projects, skills, and workspace
            preferences.
          </p>
        </div>

        {/* Readiness pill matching Figma #f2f1ee + #34a45d green */}
        <div className="inline-flex items-center gap-3 self-start rounded-[20px] bg-[var(--surface-cream)] px-4 py-2.5 sm:self-auto">
          <CheckCircle
            className="h-5 w-5 shrink-0 text-[#34a45d]"
            strokeWidth={2}
          />
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              Profile {readiness.percentage}% complete
            </p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Syncs live to Career Pass &amp; AI Studio
            </p>
          </div>
        </div>
      </div>

      {/* Segmented Tab Bar matching Figma #f2f1ee pill aesthetic */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex rounded-full bg-[var(--surface-cream)] p-1.5"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                isActive
                  ? "text-[var(--ink-primary)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {isActive ? (
                <motion.span
                  layoutId="settings-tab-pill"
                  transition={
                    prefersReducedMotion ? { duration: 0 } : TAB_SPRING
                  }
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-xs"
                />
              ) : null}
              <Icon className="relative z-10 h-4 w-4" strokeWidth={1.9} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === "profile" ? (
          <motion.div
            key="profile"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={TAB_SPRING}
            className="space-y-4"
          >
            {/* Quick section jump pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { href: "#basics", label: "Basics" },
                { href: "#education", label: "Education" },
                { href: "#skills", label: "Skills & Target Roles" },
                { href: "#experiences", label: "Projects & Experience" },
              ].map((anchor) => (
                <a
                  key={anchor.href}
                  href={anchor.href}
                  className="rounded-full bg-[var(--surface-cream)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
                >
                  {anchor.label}
                </a>
              ))}
            </div>

            <ProfileEditor
              initialProfile={profile}
              initialExperiences={experiences}
              userEmail={email}
            />
          </motion.div>
        ) : (
          <motion.div
            key="preferences"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={TAB_SPRING}
            className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          >
            {/* Appearance & Workspace Preferences card */}
            <div className="flex flex-col justify-between gap-5 rounded-[22px] bg-[var(--surface-cream)] p-6">
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  PREFERENCES
                </p>
                <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  Display &amp; walkthrough
                </h2>
                <p className="text-sm text-[var(--ink-muted)]">
                  Switch themes or queue the guided workspace tour whenever you
                  want a refresher.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-[18px] bg-[var(--surface-elevated)] px-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      Color theme
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Saved locally on this device
                    </p>
                  </div>
                  <ThemeToggle />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[var(--surface-elevated)] px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      Workspace tour
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Replay the guided intro across workslop
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleShowTourAgain}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[12px] bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    <Compass className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Show tour again</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Account card */}
            <div className="flex flex-col justify-between gap-5 rounded-[22px] bg-[var(--surface-cream)] p-6">
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  ACCOUNT
                </p>
                <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  Signed-in session
                </h2>
                <p className="text-sm text-[var(--ink-muted)]">
                  Your profile, resumes, and applications are protected by
                  Supabase Row Level Security.
                </p>
              </div>

              <div className="space-y-3 rounded-[18px] bg-[var(--surface-elevated)] p-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--ink-muted)]">Email</span>
                  <span className="truncate font-semibold text-[var(--ink-primary)]">
                    {email}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--ink-muted)]">Plan</span>
                  <span className="rounded-full bg-[#dff3e7] px-2.5 py-0.5 text-xs font-semibold text-[#17643a]">
                    Student · Free plan
                  </span>
                </div>
              </div>

              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-[#0b0c0b] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
                >
                  <LogOut className="h-4 w-4" strokeWidth={2} />
                  <span>Sign out</span>
                </button>
              </form>
            </div>

            {/* Quick links banner */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[#3b34a4] p-6 text-white sm:flex-row sm:items-center lg:col-span-2">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#e3f4e7]">
                  <Spark className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Truthful AI Guarantee</span>
                </div>
                <p className="text-base font-semibold">
                  Your profile powers Job Matching and AI Resume Studio.
                </p>
                <p className="text-xs text-[#e3f4e7]">
                  workslop never fabricates skills or experience, and always
                  asks before editing your resume.
                </p>
              </div>

              <Link
                href="/app/resumes"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-[12px] bg-[#0b0c0b] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <Suitcase className="h-4 w-4" strokeWidth={2} />
                <span>Open Resumes</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
