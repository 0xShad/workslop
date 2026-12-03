"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  CheckCircle,
  Compass,
  MapPin,
  Search,
  Spark,
  Suitcase,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import {
  saveJobToTrackerAction,
  toggleSavedJobAction,
} from "@/lib/jobs/actions";
import {
  filterAndSortMatchedJobs,
  formatEmploymentTypeLabel,
  formatPostedRelative,
  formatSalaryRange,
  formatWorkModeLabel,
  type JobSortOption,
  type JobTypeFilter,
  type JobWorkModeFilter,
  type MatchedJobListing,
} from "@/lib/jobs/schemas";
import { MatchScoreBadge } from "@/components/jobs/match-score-badge";
import { JobDetailPanel } from "@/components/jobs/job-detail-panel";

interface JobsDiscoveryProps {
  initialListings: MatchedJobListing[];
  initialSavedJobIds: string[];
  initialTrackedJobMap: Record<string, string>;
  profileSkillsCount: number;
  initialLoadError: string | null;
}

const CARD_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.36,
};

const PILL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

const SHEET_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.38,
};

const WORK_MODE_OPTIONS: ReadonlyArray<{
  id: JobWorkModeFilter;
  label: string;
}> = [
  { id: "all", label: "All Modes" },
  { id: "remote", label: "Remote" },
  { id: "hybrid", label: "Hybrid" },
  { id: "onsite", label: "On-site" },
];

const JOB_TYPE_OPTIONS: ReadonlyArray<{
  id: JobTypeFilter;
  label: string;
}> = [
  { id: "all", label: "All Types" },
  { id: "internship_ojt", label: "Internship / OJT" },
  { id: "fresh_grad", label: "Fresh Grad" },
];

const SORT_OPTIONS: ReadonlyArray<{
  id: JobSortOption;
  label: string;
}> = [
  { id: "best_match", label: "Best Match" },
  { id: "newest", label: "Newest" },
];

export function JobsDiscovery({
  initialListings,
  initialSavedJobIds,
  initialTrackedJobMap,
  profileSkillsCount,
  initialLoadError,
}: JobsDiscoveryProps) {
  const prefersReducedMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const selectedParam = searchParams.get("selected");
  const queryParam = searchParams.get("q") ?? "";
  const workModeParam = searchParams.get("workMode");
  const typeParam = searchParams.get("type");
  const savedParam = searchParams.get("saved") === "1";

  const [query, setQuery] = useState(queryParam);
  const [workMode, setWorkMode] = useState<JobWorkModeFilter>(() =>
    workModeParam === "remote" ||
    workModeParam === "hybrid" ||
    workModeParam === "onsite"
      ? workModeParam
      : "all"
  );
  const [jobType, setJobType] = useState<JobTypeFilter>(() =>
    typeParam === "internship_ojt" || typeParam === "fresh_grad"
      ? typeParam
      : "all"
  );
  const [savedOnly, setSavedOnly] = useState(savedParam);
  const [sortBy, setSortBy] = useState<JobSortOption>("best_match");

  const [savedJobIds, setSavedJobIds] = useState<string[]>(initialSavedJobIds);
  const [trackedJobMap, setTrackedJobMap] =
    useState<Record<string, string>>(initialTrackedJobMap);

  const [selectedJobId, setSelectedJobId] = useState<string | null>(() => {
    if (
      selectedParam &&
      initialListings.some((item) => item.job.id === selectedParam)
    ) {
      return selectedParam;
    }
    return initialListings[0]?.job.id ?? null;
  });

  const [mobileDetailOpen, setMobileDetailOpen] = useState<boolean>(() => {
    if (!selectedParam) return false;
    return initialListings.some((item) => item.job.id === selectedParam);
  });

  const [bannerError, setBannerError] = useState<string | null>(
    initialLoadError
  );
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [savingBookmarkId, setSavingBookmarkId] = useState<string | null>(null);
  const [savingTrackerId, setSavingTrackerId] = useState<string | null>(null);
  const [renderedAt] = useState<number>(() => Date.now());
  const [, startTransition] = useTransition();

  const savedSet = useMemo(() => new Set(savedJobIds), [savedJobIds]);

  const filteredListings = useMemo(
    () =>
      filterAndSortMatchedJobs(
        initialListings,
        { query, workMode, jobType, savedOnly, sortBy },
        savedSet
      ),
    [initialListings, query, workMode, jobType, savedOnly, sortBy, savedSet]
  );

  const activeSelectedItem = useMemo(() => {
    if (filteredListings.length === 0) return null;
    const found = filteredListings.find(
      (item) => item.job.id === selectedJobId
    );
    return found ?? filteredListings[0];
  }, [filteredListings, selectedJobId]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    workMode !== "all" ||
    jobType !== "all" ||
    savedOnly;

  // Close mobile detail sheet on Escape
  useEffect(() => {
    if (!mobileDetailOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileDetailOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileDetailOpen]);

  const handleSelectJob = (jobId: string) => {
    setSelectedJobId(jobId);
    setMobileDetailOpen(true);
  };

  const handleResetFilters = () => {
    setQuery("");
    setWorkMode("all");
    setJobType("all");
    setSavedOnly(false);
  };

  const handleToggleSave = (jobId: string) => {
    setBannerError(null);
    setBannerSuccess(null);
    setSavingBookmarkId(jobId);

    startTransition(async () => {
      const result = await toggleSavedJobAction({ jobId });
      setSavingBookmarkId(null);

      if (!result.ok) {
        setBannerError(result.error);
        return;
      }

      setSavedJobIds((prev) => {
        if (result.saved) {
          return prev.includes(jobId) ? prev : [...prev, jobId];
        }
        return prev.filter((id) => id !== jobId);
      });
    });
  };

  const handleSaveToTracker = (jobId: string) => {
    setBannerError(null);
    setBannerSuccess(null);
    setSavingTrackerId(jobId);

    startTransition(async () => {
      const result = await saveJobToTrackerAction({ jobId });
      setSavingTrackerId(null);

      if (!result.ok) {
        setBannerError(result.error);
        return;
      }

      setTrackedJobMap((prev) => ({
        ...prev,
        [jobId]: result.applicationId,
      }));

      setBannerSuccess(
        result.alreadyTracked
          ? "This role is already in your Application Tracker."
          : "Saved to your Application Tracker as Saved."
      );
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <motion.section
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0.16 } : CARD_SPRING}
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 sm:p-6"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)]">
              <Compass
                className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                strokeWidth={2}
              />
              <span>Job Discovery · PH Early-Career</span>
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-3xl">
              Roles matched to your real skills
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--ink-secondary)]">
              Every match score is transparent and grounded in your profile.
              Save roles to your tracker or apply directly on the employer&apos;s
              site.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1.5 font-semibold text-[var(--ink-secondary)]">
              {filteredListings.length}{" "}
              {filteredListings.length === 1 ? "role" : "roles"}
            </span>
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1.5 font-semibold text-[var(--ink-secondary)]">
              {Object.keys(trackedJobMap).length} in tracker
            </span>
          </div>
        </div>

        {/* Profile skills nudge if user has 0 skills */}
        {profileSkillsCount === 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/60 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5 text-xs text-[var(--accent-ink)]">
              <Spark className="h-4 w-4 shrink-0" strokeWidth={2.1} />
              <span>
                Add your skills and projects in your Profile to unlock accurate
                skill-by-skill match scores.
              </span>
            </div>
            <Link
              href="/app/profile"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Update Profile</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          </div>
        ) : null}
      </motion.section>

      {/* Banners */}
      <AnimatePresence initial={false}>
        {bannerError ? (
          <motion.div
            key="jobs-error"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--status-danger)]"
          >
            <div className="flex items-center gap-2">
              <WarningTriangle className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error"
              className="rounded-full p-1 hover:bg-black/5"
            >
              <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </motion.div>
        ) : null}

        {bannerSuccess ? (
          <motion.div
            key="jobs-success"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--status-positive)]/30 bg-[var(--tone-green-pale)] px-4 py-3 text-xs font-semibold text-[var(--status-positive)]"
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{bannerSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerSuccess(null)}
              aria-label="Dismiss notice"
              className="rounded-full p-1 hover:bg-black/5"
            >
              <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Filter & Search Bar */}
      <section
        aria-label="Filter job listings"
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4 sm:p-5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-col gap-3.5">
          {/* Search + Sort Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                strokeWidth={2}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search role, company, skill, or city..."
                aria-label="Search jobs"
                className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] py-2.5 pl-10 pr-9 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              ) : null}
            </div>

            {/* Sort Segmented Control */}
            <div
              role="group"
              aria-label="Sort jobs"
              className="inline-flex shrink-0 self-start rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-1 sm:self-auto"
            >
              {SORT_OPTIONS.map((option) => {
                const active = sortBy === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSortBy(option.id)}
                    className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="jobs-sort-pill"
                        transition={
                          prefersReducedMotion ? { duration: 0.12 } : PILL_SPRING
                        }
                        className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Pills Row */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Work Mode Pills */}
            <div
              role="group"
              aria-label="Filter by work mode"
              className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-1"
            >
              {WORK_MODE_OPTIONS.map((option) => {
                const active = workMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setWorkMode(option.id)}
                    className={`relative rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="jobs-work-mode-pill"
                        transition={
                          prefersReducedMotion ? { duration: 0.12 } : PILL_SPRING
                        }
                        className="absolute inset-0 rounded-xl bg-[var(--surface-elevated)] shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Job Type Pills */}
            <div
              role="group"
              aria-label="Filter by role type"
              className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-1"
            >
              {JOB_TYPE_OPTIONS.map((option) => {
                const active = jobType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setJobType(option.id)}
                    className={`relative rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="jobs-type-pill"
                        transition={
                          prefersReducedMotion ? { duration: 0.12 } : PILL_SPRING
                        }
                        className="absolute inset-0 rounded-xl bg-[var(--surface-elevated)] shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Saved Only Toggle */}
            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              aria-pressed={savedOnly}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                savedOnly
                  ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                strokeWidth={2}
                fill={savedOnly ? "currentColor" : "none"}
              />
              <span>Saved ({savedJobIds.length})</span>
            </button>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Main Split Workspace: List + Sticky Detail Panel */}
      {filteredListings.length === 0 ? (
        <section
          className="rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] p-10 text-center"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-cream)] text-[var(--ink-muted)]">
            <Suitcase className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[var(--ink-primary)]">
            {savedOnly
              ? "No saved roles yet"
              : "No roles match your current filters"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-muted)]">
            {savedOnly
              ? "Tap the Save button on any listing to bookmark roles you want to revisit later."
              : "Try broadening your work mode, role type, or search terms to see more early-career roles."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Clear all filters</span>
            </button>
          ) : null}
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Job Cards List */}
          <div className="space-y-3 lg:col-span-5">
            {filteredListings.map((item) => {
              const { job, match } = item;
              const isSelected = activeSelectedItem?.job.id === job.id;
              const isSaved = savedSet.has(job.id);
              const isTracked = Boolean(trackedJobMap[job.id]);
              const salaryText = formatSalaryRange(
                job.salary_min,
                job.salary_max,
                job.currency
              );

              return (
                <article
                  key={job.id}
                  onClick={() => handleSelectJob(job.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectJob(job.id);
                    }
                  }}
                  aria-current={isSelected ? "true" : undefined}
                  className={`group rounded-[22px] border p-4 transition-colors sm:p-5 ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--surface-elevated)] ring-1 ring-[var(--accent-border)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:border-[var(--accent-border)]"
                  }`}
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold leading-snug tracking-[-0.015em] text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] sm:text-base">
                        {job.title}
                      </h2>
                      <p className="mt-0.5 truncate text-xs font-medium text-[var(--ink-secondary)]">
                        {job.company}
                      </p>
                    </div>
                    <MatchScoreBadge score={match.score} />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" strokeWidth={2} />
                      <span className="truncate">{job.location}</span>
                    </span>
                    <span>·</span>
                    <span>{formatWorkModeLabel(job.work_mode)}</span>
                    <span>·</span>
                    <span>{formatEmploymentTypeLabel(job.employment_type)}</span>
                  </div>

                  {salaryText ? (
                    <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
                      {salaryText}
                    </p>
                  ) : null}

                  {/* Preview of Matched / Required Skills */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {match.matchedSkills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-positive)]"
                      >
                        {skill}
                      </span>
                    ))}
                    {match.matchedSkills.length < 3
                      ? match.missingSkills
                          .slice(0, 3 - match.matchedSkills.length)
                          .map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]"
                            >
                              {skill}
                            </span>
                          ))
                      : null}
                  </div>

                  {/* Card Footer */}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
                    <span>{formatPostedRelative(job.posted_at, renderedAt)}</span>
                    <div className="flex items-center gap-2">
                      {isTracked ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-positive)]">
                          <CheckCircle className="h-3.5 w-3.5" strokeWidth={2.2} />
                          <span>In Tracker</span>
                        </span>
                      ) : null}
                      {isSaved ? (
                        <Bookmark
                          className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                          strokeWidth={2}
                          fill="currentColor"
                        />
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right Column: Desktop Sticky Detail Panel */}
          {activeSelectedItem ? (
            <aside
              aria-label="Selected job details"
              className="hidden rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 lg:sticky lg:top-6 lg:col-span-7 lg:block"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <motion.div
                key={activeSelectedItem.job.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.16 }}
              >
                <JobDetailPanel
                  item={activeSelectedItem}
                  isSaved={savedSet.has(activeSelectedItem.job.id)}
                  trackedApplicationId={
                    trackedJobMap[activeSelectedItem.job.id] ?? null
                  }
                  savingBookmark={
                    savingBookmarkId === activeSelectedItem.job.id
                  }
                  savingTracker={savingTrackerId === activeSelectedItem.job.id}
                  renderedAt={renderedAt}
                  onToggleSave={handleToggleSave}
                  onSaveToTracker={handleSaveToTracker}
                />
              </motion.div>
            </aside>
          ) : null}
        </div>
      )}

      {/* Mobile Detail Sheet (< lg) */}
      <AnimatePresence>
        {mobileDetailOpen && activeSelectedItem ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileDetailOpen(false)}
              className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={activeSelectedItem.job.title}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: "100%" }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: "100%" }
              }
              transition={
                prefersReducedMotion ? { duration: 0.16 } : SHEET_SPRING
              }
              className="relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-[26px] border-t border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 pb-8"
              style={{ boxShadow: "var(--shadow-modal)" }}
            >
              <div
                className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--border-strong)]"
                aria-hidden="true"
              />
              <JobDetailPanel
                item={activeSelectedItem}
                isSaved={savedSet.has(activeSelectedItem.job.id)}
                trackedApplicationId={
                  trackedJobMap[activeSelectedItem.job.id] ?? null
                }
                savingBookmark={savingBookmarkId === activeSelectedItem.job.id}
                savingTracker={savingTrackerId === activeSelectedItem.job.id}
                renderedAt={renderedAt}
                onToggleSave={handleToggleSave}
                onSaveToTracker={handleSaveToTracker}
                onClose={() => setMobileDetailOpen(false)}
              />
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
