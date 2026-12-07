"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  CheckCircle,
  MapPin,
  NavArrowLeft,
  NavArrowRight,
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
import { playCue } from "@/lib/sound/cuelume";

interface JobsDiscoveryProps {
  initialListings: MatchedJobListing[];
  initialPage: number;
  initialPageSize: number;
  initialTotalCount: number;
  initialTotalPages: number;
  initialSavedJobIds: string[];
  initialTrackedJobMap: Record<string, string>;
  profileSkillsCount: number;
  initialLoadError: string | null;
}

interface PaginatedJobsApiResponse {
  ok: boolean;
  items?: MatchedJobListing[];
  pagination?: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  savedJobIds?: string[];
  trackedJobMap?: Record<string, string>;
  error?: string;
}

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

const SHEET_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.36,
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

function getCompanyInitials(company: string): string {
  const parts = company.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function JobsDiscovery({
  initialListings,
  initialPage,
  initialPageSize,
  initialTotalCount,
  initialTotalPages,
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
  const sortParam = searchParams.get("sort");

  const [query, setQuery] = useState(queryParam);
  const [debouncedQuery, setDebouncedQuery] = useState(queryParam);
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
  const [sortBy, setSortBy] = useState<JobSortOption>(() =>
    sortParam === "newest" ? "newest" : "best_match"
  );

  const [listings, setListings] = useState<MatchedJobListing[]>(initialListings);
  const [page, setPage] = useState<number>(initialPage);
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount);
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages);
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);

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
  const isFirstFetchRef = useRef(true);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (isFirstFetchRef.current) {
      isFirstFetchRef.current = false;
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(initialPageSize),
      q: debouncedQuery,
      workMode,
      type: jobType,
      saved: savedOnly ? "1" : "0",
      sort: sortBy,
    });

    setIsLoadingPage(true);
    setBannerError(null);

    fetch(`/api/jobs?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json()) as PaginatedJobsApiResponse;
        if (!res.ok || !data.ok) {
          throw new Error(
            data.error ?? "We couldn't load this page of jobs right now."
          );
        }
        const nextItems = data.items ?? [];
        setListings(nextItems);
        setTotalCount(data.pagination?.totalCount ?? nextItems.length);
        setTotalPages(data.pagination?.totalPages ?? 1);
        if (data.pagination?.page && data.pagination.page !== page) {
          setPage(data.pagination.page);
        }
        if (data.savedJobIds) {
          setSavedJobIds(data.savedJobIds);
        }
        if (data.trackedJobMap) {
          setTrackedJobMap(data.trackedJobMap);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setBannerError(
          err instanceof Error
            ? err.message
            : "We couldn't load job listings right now."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingPage(false);
        }
      });

    return () => controller.abort();
  }, [
    page,
    initialPageSize,
    debouncedQuery,
    workMode,
    jobType,
    savedOnly,
    sortBy,
  ]);

  useEffect(() => {
    if (!bannerSuccess) return;
    const timer = window.setTimeout(() => setBannerSuccess(null), 3200);
    return () => window.clearTimeout(timer);
  }, [bannerSuccess]);

  const savedSet = useMemo(() => new Set(savedJobIds), [savedJobIds]);

  const activeSelectedItem = useMemo(() => {
    if (listings.length === 0) return null;
    const found = listings.find((item) => item.job.id === selectedJobId);
    return found ?? listings[0];
  }, [listings, selectedJobId]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    workMode !== "all" ||
    jobType !== "all" ||
    savedOnly;

  const pageNumbers = useMemo(
    () => buildPageNumbers(page, totalPages),
    [page, totalPages]
  );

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

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.min(totalPages, Math.max(1, nextPage));
    if (clamped === page) return;
    setPage(clamped);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetFilters = () => {
    setQuery("");
    setDebouncedQuery("");
    setWorkMode("all");
    setJobType("all");
    setSavedOnly(false);
    setPage(1);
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
        playCue("error");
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
        playCue("error");
        return;
      }

      playCue("success");
      setTrackedJobMap((prev) => ({
        ...prev,
        [jobId]: result.applicationId,
      }));

      setBannerSuccess(
        result.alreadyTracked
          ? "This role is already in your Application Tracker."
          : "Added to your Applications Kanban board under Saved."
      );
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Editorial Header matching Home & Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            Find jobs
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Early-career roles matched transparently against your real skills.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 self-start rounded-full bg-[var(--surface-cream)] px-4 py-2 text-xs font-medium text-[var(--ink-muted)] sm:self-auto">
          <span>
            <strong className="font-mono font-semibold text-[var(--ink-primary)]">
              {totalCount}
            </strong>{" "}
            {totalCount === 1 ? "role" : "roles"}
          </span>
          <span className="h-3 w-px bg-[var(--border-hairline)]" />
          <span>
            <strong className="font-mono font-semibold text-[var(--ink-primary)]">
              {Object.keys(trackedJobMap).length}
            </strong>{" "}
            tracked
          </span>
        </div>
      </div>

      {/* Figma Spotlight Indigo Search & Filter Hero (#3b34a4 + #6ab760) */}
      <section className="rounded-[22px] bg-[#3b34a4] p-5 text-white sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* White Search Pill */}
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747574]"
                strokeWidth={2}
              />
              <input
                type="text"
                inputMode="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search roles, companies, or skills (e.g. React, UI/UX, Manila)..."
                aria-label="Search jobs"
                className="h-12 w-full rounded-full bg-white pl-11 pr-10 text-sm font-medium text-[#0b0c0b] placeholder:text-[#747574] focus:outline-none focus:ring-2 focus:ring-white/60"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setDebouncedQuery("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#747574] hover:text-[#0b0c0b]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2.2} />
                </button>
              ) : null}
            </div>

            {/* Sort Segmented Pill */}
            <div className="inline-flex shrink-0 rounded-full bg-white/15 p-1 backdrop-blur-xs">
              {SORT_OPTIONS.map((option) => {
                const active = sortBy === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setSortBy(option.id);
                      setPage(1);
                    }}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-white text-[#0b0c0b]"
                        : "text-white/85 hover:text-white"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Pills Row */}
          <div className="flex flex-wrap items-center gap-2">
            {WORK_MODE_OPTIONS.map((option) => {
              const active = workMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setWorkMode(option.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#6ab760] text-white"
                      : "bg-white/15 text-white/90 hover:bg-white/25"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}

            <span
              className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block"
              aria-hidden="true"
            />

            {JOB_TYPE_OPTIONS.map((option) => {
              const active = jobType === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setJobType(option.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-white text-[#0b0c0b]"
                      : "bg-white/15 text-white/90 hover:bg-white/25"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setSavedOnly((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={savedOnly}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                savedOnly
                  ? "bg-[#0b0c0b] text-white"
                  : "bg-white/15 text-white/90 hover:bg-white/25"
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                strokeWidth={2}
                fill={savedOnly ? "currentColor" : "none"}
              />
              <span>Saved</span>
              <span className="font-mono text-[11px] opacity-80">
                {savedJobIds.length}
              </span>
            </button>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto text-xs font-semibold text-white/85 underline-offset-2 hover:text-white hover:underline"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Profile skills nudge if user has 0 skills */}
      {profileSkillsCount === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[var(--surface-cream)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 text-xs font-medium text-[var(--ink-secondary)]">
            <Spark className="h-4 w-4 shrink-0 text-[#34a45d]" strokeWidth={2.1} />
            <span>
              Add your skills in Settings to unlock accurate skill-by-skill
              match scores.
            </span>
          </div>
          <Link
            href="/app/settings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
          >
            <span>Update profile</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </Link>
        </div>
      ) : null}

      {/* Feedback Banners */}
      <AnimatePresence initial={false}>
        {bannerError ? (
          <motion.div
            key="jobs-error"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[18px] border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--status-danger)]"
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
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)] shadow-lg"
          >
            <CheckCircle className="h-4 w-4 text-[#4cd07d]" strokeWidth={2.2} />
            <span>{bannerSuccess}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Main Master-Detail Content */}
      <div ref={listTopRef} className="scroll-mt-6" />
      {listings.length === 0 && !isLoadingPage ? (
        <div className="rounded-[22px] bg-[var(--surface-cream)] px-6 py-14 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
            <Suitcase className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            No roles match these filters
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--ink-muted)]">
            Try clearing one of your filters or broadening your search term.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left Column: Warm Cream Container with White Job Cards */}
          <div
            className={`space-y-2.5 rounded-[22px] bg-[var(--surface-cream)] p-3.5 transition-opacity lg:col-span-5 ${
              isLoadingPage ? "opacity-65" : "opacity-100"
            }`}
          >
            {listings.map((item) => {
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
                  className={`cursor-pointer rounded-[18px] bg-[var(--surface-elevated)] p-4 text-left transition-all ${
                    isSelected
                      ? "ring-2 ring-[var(--ink-primary)]"
                      : "hover:ring-1 hover:ring-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-cream)] text-xs font-bold tracking-tight text-[var(--ink-primary)]">
                        {getCompanyInitials(job.company)}
                      </span>
                      <div className="min-w-0">
                        <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                          {job.title}
                        </h2>
                        <p className="mt-0.5 truncate text-xs font-medium text-[var(--ink-muted)]">
                          {job.company}
                        </p>
                      </div>
                    </div>

                    <MatchScoreBadge score={match.score} size="sm" />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    <span className="rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5">
                      {formatWorkModeLabel(job.work_mode)}
                    </span>
                    <span className="rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5">
                      {formatEmploymentTypeLabel(job.employment_type)}
                    </span>
                    {job.source_name ? (
                      <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[var(--ink-muted)]">
                        {job.source_name}
                      </span>
                    ) : null}
                    {salaryText ? (
                      <span className="font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
                        {salaryText}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
                    <span className="inline-flex min-w-0 items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.9} />
                      <span className="truncate">
                        {job.location || "Philippines"}
                      </span>
                      <span>·</span>
                      <span className="shrink-0">
                        {formatPostedRelative(job.posted_at, renderedAt)}
                      </span>
                    </span>

                    <div className="flex shrink-0 items-center gap-2">
                      {isTracked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#dff3e7] px-2 py-0.5 text-[10px] font-semibold text-[#17643a]">
                          <CheckCircle className="h-3 w-3" strokeWidth={2.2} />
                          <span>Tracked</span>
                        </span>
                      ) : null}
                      {isSaved ? (
                        <Bookmark
                          className="h-3.5 w-3.5 text-[var(--ink-primary)]"
                          strokeWidth={2}
                          fill="currentColor"
                        />
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}

            {totalPages > 1 ? (
              <nav
                aria-label="Jobs pagination"
                className="flex flex-wrap items-center justify-between gap-2 pt-2"
              >
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1 || isLoadingPage}
                  className="inline-flex h-9 items-center gap-1 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <NavArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>Prev</span>
                </button>

                <div className="flex items-center gap-1">
                  {pageNumbers.map((entry, idx) =>
                    entry === "ellipsis" ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1.5 font-mono text-xs text-[var(--ink-muted)]"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        onClick={() => handlePageChange(entry)}
                        disabled={isLoadingPage}
                        aria-current={entry === page ? "page" : undefined}
                        className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-[12px] px-2.5 font-mono text-xs font-semibold transition-colors ${
                          entry === page
                            ? "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                            : "border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:bg-[var(--surface-stone)]"
                        }`}
                      >
                        {entry}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages || isLoadingPage}
                  className="inline-flex h-9 items-center gap-1 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Next</span>
                  <NavArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              </nav>
            ) : null}
          </div>

          {/* Right Column: Sticky Warm Cream Detail Panel */}
          {activeSelectedItem ? (
            <aside
              aria-label="Selected job details"
              className="hidden rounded-[22px] bg-[var(--surface-cream)] p-5 lg:sticky lg:top-6 lg:col-span-7 lg:block"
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
              className="relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-[26px] bg-[var(--surface-cream)] p-5 pb-8"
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
