"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChatBubble,
  Code,
  Community,
  DesignPencil,
  Eye,
  NavArrowDown,
  Presentation,
  Search,
  Settings,
  Spark,
  Xmark,
} from "iconoir-react";
import { LanyardPass } from "@/components/profile/lanyard-pass";
import { UserAvatar } from "@/components/ui/user-avatar";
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
  readiness,
  totalApplications,
  interviewCount,
  activityTimestamps,
}: ProfileShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const lanyardAnchorRef = useRef<HTMLDivElement | null>(null);
  const [publicModalOpen, setPublicModalOpen] = useState(false);
  const [zoomTarget, setZoomTarget] = useState({ x: 0, y: 0, scale: 1.2 });
  const [showAllSkills, setShowAllSkills] = useState(false);

  function openPublicZoom() {
    if (lanyardAnchorRef.current) {
      const rect = lanyardAnchorRef.current.getBoundingClientRect();
      const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
      const dy = window.innerHeight / 2 - (rect.top + rect.height / 2);
      const nextScale = window.innerWidth < 640 ? 1.06 : 1.24;
      setZoomTarget({ x: dx, y: dy, scale: nextScale });
    }
    setPublicModalOpen(true);
  }
  const [skillLevels, setSkillLevels] = useState<Record<string, number>>(
    () => profile.skill_levels ?? {}
  );
  const [savingSkill, setSavingSkill] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setNowMs(Date.now()));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!publicModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPublicModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [publicModalOpen]);

  const heatmap =
    nowMs !== null
      ? buildFourWeekHeatmap(activityTimestamps, nowMs)
      : { cells: [], totalInWindow: 0, activeDays: 0 };

  const memberId = formatMemberId(userId);
  const displayName =
    profile.full_name.trim() || email.split("@")[0] || "Student";
  const skills = profile.skills ?? [];
  const visibleSkills = showAllSkills ? skills : skills.slice(0, 10);
  const hasMoreSkills = skills.length > 10;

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
      {/* Top Hero Split: 3D Swinging Lanyard Pass (Left) + Identity & 4-Week Heatmap (Right) */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[336px_minmax(0,1fr)]">
        {/* Left: Single Live Interactive 3D Career Pass — slowly glides & zooms in place on Public view */}
        <div
          ref={lanyardAnchorRef}
          className="relative flex justify-center lg:justify-start"
        >
          <motion.div
            animate={
              publicModalOpen
                ? prefersReducedMotion
                  ? { x: zoomTarget.x, y: zoomTarget.y, scale: 1.08 }
                  : {
                      x: zoomTarget.x,
                      y: zoomTarget.y,
                      scale: zoomTarget.scale,
                    }
                : { x: 0, y: 0, scale: 1 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.2 }
                : { duration: 0.95, ease: [0.22, 1, 0.36, 1] }
            }
            className={publicModalOpen ? "relative z-50" : "relative z-10"}
          >
            <LanyardPass
              fullName={displayName}
              email={email}
              avatarUrl={profile.avatar_url}
              memberId={memberId}
              statusLabel={statusLabel}
              university={profile.university}
              location={profile.location}
              skills={skills}
              applicationsCount={totalApplications}
              interviewsCount={interviewCount}
            />
          </motion.div>
        </div>

        {/* Right: Profile Identity + 4-Week Activity Heatmap */}
        <div className="min-w-0 space-y-6 pt-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <UserAvatar
                  src={profile.avatar_url}
                  alt={displayName}
                  initials={initials}
                  className="h-[76px] w-[76px]"
                  textClassName="text-2xl font-bold"
                />
                <Link
                  href="/app/settings"
                  aria-label="Edit profile in settings"
                  className="absolute -bottom-0.5 -right-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0b0c0b] text-white shadow-sm transition-transform hover:scale-105 dark:bg-white dark:text-[#0b0c0b]"
                >
                  <Camera className="h-3.5 w-3.5" strokeWidth={2} />
                </Link>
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

            {/* Action pills (Public view spotlight + Settings) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openPublicZoom}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                <Eye className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Public view</span>
              </button>

              <Link
                href="/app/settings"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                <Settings className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Settings</span>
              </Link>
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

      {/* Middle: CAREER SKILLS */}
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

          <Link
            href="/app/settings#skills"
            className="inline-flex items-baseline gap-1.5 rounded-full bg-[var(--surface-cream)] px-4 py-2 transition-colors hover:bg-[var(--surface-stone)]"
          >
            <span className="text-lg font-bold leading-none text-[var(--ink-primary)]">
              {skills.length}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">
              {skills.length === 1 ? "skill" : "skills"}
            </span>
          </Link>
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
            <Link
              href="/app/settings#skills"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b0c0b] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
            >
              Add skills in Settings
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
              {visibleSkills.map((skill, index) => {
              const palette = SKILL_PALETTE[index % SKILL_PALETTE.length];
              const Icon = palette.icon;
              const level = resolveSkillLevel(skill, skillLevels);
              const filledSegments = Math.round(level / 10);

              return (
                <div key={skill} className="flex items-center gap-3.5">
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

            {hasMoreSkills ? (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllSkills((prev) => !prev)}
                  aria-expanded={showAllSkills}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                >
                  <span>
                    {showAllSkills
                      ? "Show less"
                      : `View all (${skills.length})`}
                  </span>
                  <NavArrowDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      showAllSkills ? "rotate-180" : ""
                    }`}
                    strokeWidth={2.2}
                  />
                </button>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Bottom: Your next career step */}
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
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
            }
            transition={MODAL_SPRING}
            className="fixed bottom-5 right-5 z-50 rounded-full bg-[#0b0c0b] px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-white dark:text-[#0b0c0b]"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Slow Cinematic Backdrop + Back/Close Controls (same live ID zooms over this) */}
      <AnimatePresence>
        {publicModalOpen ? (
          <>
            <motion.div
              key="public-zoom-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
              }
              onClick={() => setPublicModalOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-40 bg-[var(--surface-canvas)]/90 backdrop-blur-md"
            />

            <motion.div
              key="public-zoom-controls"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }
              }
              className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex max-w-[1320px] items-center justify-between px-6 py-5 sm:px-8"
            >
              <button
                type="button"
                onClick={() => setPublicModalOpen(false)}
                className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                <span>Back to profile</span>
              </button>

              <div className="pointer-events-auto flex items-center gap-2">
                <span className="hidden rounded-full bg-[var(--surface-cream)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink-muted)] sm:inline-flex">
                  PUBLIC CAREER PASS · {memberId}
                </span>
                <button
                  type="button"
                  onClick={() => setPublicModalOpen(false)}
                  aria-label="Close public view"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </motion.div>

            <motion.p
              key="public-zoom-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { duration: 0.6, delay: 0.25 }
              }
              className="pointer-events-none fixed inset-x-0 bottom-6 z-50 text-center text-xs text-[var(--ink-muted)]"
            >
              Drag to swing · Click Flip pass to inspect the back · Press Esc to
              zoom out
            </motion.p>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
