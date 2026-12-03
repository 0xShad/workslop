"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Camera,
  ChatBubble,
  Code,
  Community,
  DesignPencil,
  EditPencil,
  Eye,
  Presentation,
  Search,
  Settings,
  Spark,
  Xmark,
} from "iconoir-react";
import { LanyardPass } from "@/components/profile/lanyard-pass";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { updateSkillLevelAction } from "@/lib/profile/actions";
import {
  buildFourWeekHeatmap,
  formatMemberId,
  resolveSkillLevel,
} from "@/lib/profile/activity";
import type {
  ExperienceRecord,
  ProfileRecord,
} from "@/lib/profile/schemas";
import type { ProfileReadinessSummary } from "@/lib/dashboard/readiness";

export interface ProfileShowcaseProps {
  userId: string;
  email: string;
  initials: string;
  statusLabel: string;
  profile: ProfileRecord;
  experiences: ExperienceRecord[];
  readiness: ProfileReadinessSummary;
  totalApplications: number;
  interviewCount: number;
  activityTimestamps: string[];
}

const SKILL_PALETTE = [
  { active: "#22a055", inactive: "#dff3e7", icon: Spark },
  { active: "#3b82f6", inactive: "#dbeafe", icon: DesignPencil },
  { active: "#f97316", inactive: "#ffedd5", icon: Search },
  { active: "#ef4444", inactive: "#fee2e2", icon: Code },
  { active: "#9333ea", inactive: "#f3e8ff", icon: ChatBubble },
  { active: "#16a34a", inactive: "#dcfce7", icon: Community },
  { active: "#eab308", inactive: "#fef9c3", icon: Presentation },
] as const;

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3, string> = {
  0: "bg-[#e3e1de] text-transparent dark:bg-[#2c2c2e]",
  1: "bg-[#fdeeb8] text-[#7c5800] dark:bg-[#4a3b14] dark:text-[#fde68a]",
  2: "bg-[#f8cf6c] text-[#664600] dark:bg-[#785914] dark:text-[#fef3c7]",
  3: "bg-[#f2b01e] text-[#452f00] dark:bg-[#ca8a04] dark:text-[#0a0a0a]",
};

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

export function ProfileShowcase({
  userId,
  email,
  initials,
  statusLabel,
  profile,
  experiences,
  readiness,
  totalApplications,
  interviewCount,
  activityTimestamps,
}: ProfileShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [publicModalOpen, setPublicModalOpen] = useState(false);
  const [skillLevels, setSkillLevels] = useState<Record<string, number>>(
    () => profile.skill_levels ?? {}
  );
  const [savingSkill, setSavingSkill] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Compute 4-week heatmap on client after mount to stay Next.js 16 Cache-Components safe
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setNowMs(Date.now()));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!editModalOpen && !publicModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEditModalOpen(false);
        setPublicModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editModalOpen, publicModalOpen]);

  const heatmap =
    nowMs !== null
      ? buildFourWeekHeatmap(activityTimestamps, nowMs)
      : { cells: [], totalInWindow: 0, activeDays: 0 };

  const memberId = formatMemberId(userId);
  const displayName = profile.full_name.trim() || email.split("@")[0] || "Student";
  const skills = profile.skills ?? [];

  function handleSkillSegmentClick(skill: string, level: number) {
    const previous = skillLevels[skill];
    setSkillLevels((prev) => ({ ...prev, [skill]: level }));
    setSavingSkill(skill);

    startTransition(async () => {
      const result = await updateSkillLevelAction({ skill, level });
      setSavingSkill(null);
      if (result.ok) {
        setSkillLevels(result.skillLevels);
        setToast(`Saved ${skill} at ${level}%`);
        window.setTimeout(() => setToast(null), 2200);
      } else {
        setSkillLevels((prev) => {
          const copy = { ...prev };
          if (previous === undefined) delete copy[skill];
          else copy[skill] = previous;
          return copy;
        });
        setToast(result.error);
        window.setTimeout(() => setToast(null), 3000);
      }
    });
  }

  const preferenceLine = `Open to ${statusLabel.toLowerCase()} · ${
    profile.location.trim() || "Metro Manila & remote"
  }`;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Hero Split: Swinging Lanyard Pass (Left) + Identity & 4-Week Heatmap (Right) */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[276px_minmax(0,1fr)]">
        {/* Left: Interactive Swinging Career Pass */}
        <div className="flex justify-center lg:justify-start">
          <LanyardPass
            fullName={displayName}
            email={email}
            memberId={memberId}
            statusLabel={statusLabel}
            applicationsCount={totalApplications}
            interviewsCount={interviewCount}
          />
        </div>

        {/* Right: Profile Identity + 4-Week Activity Heatmap */}
        <div className="min-w-0 space-y-6 pt-2">
          {/* Identity header row */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[var(--accent-soft)] text-2xl font-bold text-[var(--accent-ink)]">
                  {initials}
                </div>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  aria-label="Edit profile"
                  className="absolute -bottom-0.5 -right-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0b0c0b] text-white shadow-sm transition-transform hover:scale-105 dark:bg-white dark:text-[#0b0c0b]"
                >
                  <Camera className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>

              <div className="min-w-0">
                <h1 className="text-2xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[34px]">
                  {displayName}
                </h1>
                <p className="mt-1 truncate text-sm text-[var(--ink-muted)]">
                  {email}
                </p>
              </div>
            </div>

            {/* Action pills (Edit pencil, Public view, Settings) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                aria-label="Edit profile details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
              >
                <EditPencil className="h-4 w-4" strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => setPublicModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                <Eye className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Public view</span>
              </button>

              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                <Settings className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Settings</span>
              </button>
            </div>
          </div>

          {/* 4-Week Activity Heatmap */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                LAST 4 WEEKS
              </span>
              <span className="text-[var(--ink-muted)]">
                {heatmap.totalInWindow}{" "}
                {heatmap.totalInWindow === 1 ? "application" : "applications"} ·{" "}
                {heatmap.activeDays}{" "}
                {heatmap.activeDays === 1 ? "active day" : "active days"}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {heatmap.cells.length > 0
                ? heatmap.cells.map((cell) => (
                    <div
                      key={cell.dateKey}
                      title={`${cell.label}: ${cell.count} ${cell.count === 1 ? "application" : "applications"}`}
                      className={`flex h-11 items-center justify-center rounded-[10px] text-xs font-semibold transition-colors sm:h-14 ${
                        HEATMAP_COLORS[cell.intensity]
                      }`}
                    >
                      {cell.count > 0 ? cell.count : ""}
                    </div>
                  ))
                : Array.from({ length: 28 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-11 animate-pulse rounded-[10px] bg-[var(--surface-cream)] sm:h-14"
                    />
                  ))}
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-0.5 text-[11px] text-[var(--ink-muted)]">
              <span>Less</span>
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#e3e1de] dark:bg-[#2c2c2e]" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#fdeeb8]" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#f8cf6c]" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#f2b01e]" />
              <span>More</span>
            </div>
          </div>
        </div>
      </section>

      {/* Middle: CAREER SKILLS (10-segment interactive proficiency bars) */}
      <section id="skills" className="scroll-mt-24 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              CAREER SKILLS
            </p>
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
              Your self-assessed strengths. Click any bar to adjust.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="inline-flex items-baseline gap-1.5 rounded-full bg-[var(--surface-cream)] px-4 py-2 transition-colors hover:bg-[var(--surface-stone)]"
          >
            <span className="text-lg font-bold leading-none text-[var(--ink-primary)]">
              {skills.length}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">
              {skills.length === 1 ? "skill" : "skills"}
            </span>
          </button>
        </div>

        {skills.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[var(--surface-cream)] p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No skills added yet
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Add your real coursework, tools, and strengths to unlock job
                match scores.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b0c0b] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
            >
              Add skills
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
            {skills.map((skill, index) => {
              const palette = SKILL_PALETTE[index % SKILL_PALETTE.length];
              const Icon = palette.icon;
              const level = resolveSkillLevel(skill, skillLevels);
              const filledSegments = Math.round(level / 10);

              return (
                <div
                  key={skill}
                  className="flex items-center gap-3.5"
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: palette.active }}
                    strokeWidth={2}
                  />
                  <span className="w-28 shrink-0 truncate text-sm font-medium text-[var(--ink-primary)] sm:w-32">
                    {skill}
                  </span>

                  <div
                    role="group"
                    aria-label={`${skill} proficiency ${level}%`}
                    className="flex flex-1 items-center gap-1"
                  >
                    {Array.from({ length: 10 }).map((_, segIdx) => {
                      const segValue = (segIdx + 1) * 10;
                      const filled = segIdx < filledSegments;
                      return (
                        <button
                          key={segValue}
                          type="button"
                          onClick={() =>
                            handleSkillSegmentClick(skill, segValue)
                          }
                          aria-label={`Set ${skill} to ${segValue}%`}
                          className="h-2.5 flex-1 rounded-[3px] transition-transform hover:scale-y-125 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)]"
                          style={{
                            backgroundColor: filled
                              ? palette.active
                              : palette.inactive,
                          }}
                        />
                      );
                    })}
                  </div>

                  <span className="w-10 shrink-0 text-right font-mono text-xs font-semibold text-[var(--ink-primary)]">
                    {savingSkill === skill ? "…" : `${level}%`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom: Your next career step (matches Figma banner) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[21px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[23px]">
            Your next career step
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">{preferenceLine}</p>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[var(--surface-cream)] px-6 py-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Your profile is {readiness.percentage}% complete. Let&apos;s tell
              the rest of your story.
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              Add projects and let AI turn your potential into a tailored
              resume.
            </p>
          </div>

          <Link
            href="/app/resumes"
            className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2.5 rounded-[12px] bg-[#0b0c0b] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:w-auto dark:bg-white dark:text-[#0b0c0b]"
          >
            <span>Build my AI resume</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
      </section>

      {/* Toast feedback */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={MODAL_SPRING}
            className="fixed bottom-5 right-5 z-50 rounded-full bg-[#0b0c0b] px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-white dark:text-[#0b0c0b]"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Modern Centered Frosted-Glass Edit Profile Modal (no slide-over drawer) */}
      <AnimatePresence>
        {editModalOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Edit profile and experiences"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditModalOpen(false)}
              className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-sm"
            />
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              transition={MODAL_SPRING}
              className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-cream)]"
              style={{ boxShadow: "var(--shadow-modal)" }}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                    Edit Career Profile
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Changes sync live to your Career Pass, Job Match, and AI
                    Resume Studio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  aria-label="Close edit profile modal"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] hover:bg-[var(--surface-stone)]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>

              <div className="overflow-y-auto p-4 sm:p-6">
                <ProfileEditor
                  initialProfile={profile}
                  initialExperiences={experiences}
                  userEmail={email}
                />
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Public View Preview Modal */}
      <AnimatePresence>
        {publicModalOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Public profile preview"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPublicModalOpen(false)}
              className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-sm"
            />
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              transition={MODAL_SPRING}
              className="relative z-10 w-full max-w-md rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
              style={{ boxShadow: "var(--shadow-modal)" }}
            >
              <button
                type="button"
                onClick={() => setPublicModalOpen(false)}
                aria-label="Close public view"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)]"
              >
                <Xmark className="h-4 w-4" strokeWidth={2} />
              </button>

              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-primary)]">
                Public Career Pass Preview
              </p>
              <h2 className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
                {displayName}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {profile.degree ? `${profile.degree} · ` : ""}
                {profile.university || statusLabel}
              </p>

              {profile.bio ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {profile.bio}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-1.5">
                {skills.slice(0, 8).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-[var(--surface-cream)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              <p className="mt-4 text-xs text-[var(--ink-muted)]">
                {experiences.length}{" "}
                {experiences.length === 1
                  ? "verified project / experience"
                  : "verified projects & experiences"}{" "}
                · Private by default until you export or share.
              </p>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
