"use client";

import { useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle,
  KanbanBoard,
  MapPin,
  OpenNewWindow,
  Plus,
  Search,
  Suitcase,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import { updateApplicationStatusAction } from "@/lib/applications/actions";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  filterApplications,
  formatWorkTypeLabel,
  isSafeJobUrl,
  summarizeApplications,
  type ApplicationActivityRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type ApplicationStatusFilter,
} from "@/lib/applications/schemas";
import { AddApplicationModal } from "@/components/applications/add-application-modal";
import { ApplicationDetailDrawer } from "@/components/applications/application-detail-drawer";
import {
  formatReminderDateTime,
  formatShortDate,
} from "@/components/applications/date-utils";

interface ApplicationTrackerProps {
  initialApplications: ApplicationRecord[];
  initialActivitiesByApplicationId: Record<string, ApplicationActivityRecord[]>;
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

const QUICK_TRANSITION_STATUSES: ReadonlyArray<ApplicationStatus> = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
];

export function ApplicationTracker({
  initialApplications,
  initialActivitiesByApplicationId,
  initialLoadError,
}: ApplicationTrackerProps) {
  const prefersReducedMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const initialSelectedParam = searchParams.get("selected");

  const [applications, setApplications] =
    useState<ApplicationRecord[]>(initialApplications);
  const [activitiesByAppId, setActivitiesByAppId] = useState<
    Record<string, ApplicationActivityRecord[]>
  >(initialActivitiesByApplicationId);

  const [statusFilter, setStatusFilter] =
    useState<ApplicationStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (!initialSelectedParam) return null;
    return initialApplications.some((app) => app.id === initialSelectedParam)
      ? initialSelectedParam
      : null;
  });

  const [bannerError, setBannerError] = useState<string | null>(
    initialLoadError
  );
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [renderedAt] = useState<number>(() => Date.now());
  const [, startStatusTransition] = useTransition();

  const summary = useMemo(
    () => summarizeApplications(applications),
    [applications]
  );

  const filteredApplications = useMemo(
    () =>
      filterApplications(applications, {
        status: statusFilter,
        query: searchQuery,
      }),
    [applications, statusFilter, searchQuery]
  );

  const selectedApplication = useMemo(
    () => applications.find((app) => app.id === selectedId) ?? null,
    [applications, selectedId]
  );

  const handleCreated = (
    application: ApplicationRecord,
    activity: ApplicationActivityRecord | null
  ) => {
    setApplications((prev) => [application, ...prev]);
    if (activity) {
      setActivitiesByAppId((prev) => ({
        ...prev,
        [application.id]: [activity, ...(prev[application.id] ?? [])],
      }));
    }
    setBannerError(null);
    setBannerSuccess(
      `Added ${application.role_title} at ${application.company}.`
    );
  };

  const handleUpdated = (
    updated: ApplicationRecord,
    activity: ApplicationActivityRecord | null
  ) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === updated.id ? updated : app))
    );
    if (activity) {
      setActivitiesByAppId((prev) => ({
        ...prev,
        [updated.id]: [activity, ...(prev[updated.id] ?? [])],
      }));
    }
    setBannerError(null);
  };

  const handleDeleted = (applicationId: string) => {
    setApplications((prev) => prev.filter((app) => app.id !== applicationId));
    setActivitiesByAppId((prev) => {
      const next = { ...prev };
      delete next[applicationId];
      return next;
    });
    setSelectedId(null);
    setBannerError(null);
    setBannerSuccess("Application removed from tracker.");
  };

  const handleActivityAdded = (activity: ApplicationActivityRecord) => {
    setActivitiesByAppId((prev) => ({
      ...prev,
      [activity.application_id]: [
        activity,
        ...(prev[activity.application_id] ?? []),
      ],
    }));
  };

  const handleQuickStatusChange = (
    application: ApplicationRecord,
    nextStatus: ApplicationStatus
  ) => {
    if (application.status === nextStatus || updatingStatusId) return;

    setBannerError(null);
    setBannerSuccess(null);
    setUpdatingStatusId(application.id);

    startStatusTransition(async () => {
      const result = await updateApplicationStatusAction({
        id: application.id,
        status: nextStatus,
      });

      setUpdatingStatusId(null);

      if (!result.ok) {
        setBannerError(result.error);
        return;
      }

      handleUpdated(result.application, result.activity);
      setBannerSuccess(
        `${application.company} moved to ${APPLICATION_STATUS_META[nextStatus].label}.`
      );
    });
  };

  const summaryTiles: Array<{
    key: string;
    label: string;
    value: number;
    filterValue: ApplicationStatusFilter;
    dotClass: string;
    toneBg: string;
  }> = [
    {
      key: "saved",
      label: "Saved",
      value: summary.saved,
      filterValue: "saved",
      dotClass: "bg-[var(--ink-muted)]",
      toneBg: "bg-[var(--surface-cream)]",
    },
    {
      key: "applied",
      label: "Applied",
      value: summary.applied,
      filterValue: "applied",
      dotClass: "bg-[var(--accent-primary)]",
      toneBg: "bg-[var(--accent-soft)]/55",
    },
    {
      key: "interview",
      label: "Interview",
      value: summary.interview,
      filterValue: "interview",
      dotClass: "bg-[var(--tone-purple)]",
      toneBg: "bg-[var(--tone-purple-pale)]/65",
    },
    {
      key: "offer",
      label: "Offer",
      value: summary.offer,
      filterValue: "offer",
      dotClass: "bg-[var(--status-positive)]",
      toneBg: "bg-[var(--tone-green-pale)]/65",
    },
    {
      key: "closed",
      label: "Closed",
      value: summary.closed,
      filterValue: "rejected",
      dotClass: "bg-[var(--status-danger)]",
      toneBg: "bg-[var(--status-danger-soft)]/45",
    },
  ];

  const filterPills: Array<{
    id: ApplicationStatusFilter;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All", count: summary.total },
    ...APPLICATION_STATUSES.map((status) => ({
      id: status,
      label: APPLICATION_STATUS_META[status].label,
      count: summary[status],
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Header + Summary Strip */}
      <motion.section
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0.16 } : CARD_SPRING}
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 sm:p-6"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              Application Tracker
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-3xl">
              Your job search pipeline
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Track every internship and entry-level role, move stages in one
              click, and never miss a follow-up.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>Add Application</span>
          </button>
        </div>

        {/* Live Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {summaryTiles.map((tile) => {
            const isSelected = statusFilter === tile.filterValue;
            return (
              <button
                key={tile.key}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) =>
                    prev === tile.filterValue ? "all" : tile.filterValue
                  )
                }
                className={`rounded-2xl border p-3.5 text-left transition-colors ${tile.toneBg} ${
                  isSelected
                    ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/15"
                    : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${tile.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="truncate text-xs font-medium text-[var(--ink-muted)]">
                    {tile.label}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                  {tile.value}
                </p>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Banners */}
      <AnimatePresence>
        {bannerError ? (
          <motion.div
            key="banner-error"
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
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
              className="shrink-0 opacity-80 hover:opacity-100"
            >
              <Xmark className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </motion.div>
        ) : null}

        {bannerSuccess ? (
          <motion.div
            key="banner-success"
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] px-4 py-3 text-xs font-semibold text-[var(--status-positive)]"
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{bannerSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerSuccess(null)}
              aria-label="Dismiss message"
              className="shrink-0 opacity-80 hover:opacity-100"
            >
              <Xmark className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Search & Status Filter Rail */}
      <section
        aria-label="Search and filter applications"
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4 sm:p-5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={2}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, role, location..."
              aria-label="Search applications"
              className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] py-2 pr-9 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/15"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <Xmark className="h-3.5 w-3.5" strokeWidth={2.4} />
              </button>
            ) : null}
          </div>

          {/* Animated Status Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter by application stage"
            className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0"
          >
            {filterPills.map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(pill.id)}
                  className={`relative shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "text-white"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="tracker-filter-pill"
                      transition={
                        prefersReducedMotion ? { duration: 0.12 } : PILL_SPRING
                      }
                      className="absolute inset-0 rounded-full bg-[var(--accent-primary)]"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{pill.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[var(--surface-cream)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {pill.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Applications List or Empty States */}
      {applications.length === 0 ? (
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? { duration: 0.16 } : CARD_SPRING}
          className="rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] px-6 py-12 text-center"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <KanbanBoard className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
            Start tracking your applications
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">
            Log internships, graduate programs, or roles you want to apply to.
            Every reminder you set syncs automatically to your Dashboard.
          </p>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>Add your first application</span>
          </button>
        </motion.section>
      ) : filteredApplications.length === 0 ? (
        <section className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-6 py-10 text-center">
          <p className="text-base font-semibold text-[var(--ink-primary)]">
            No matching applications
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Try another keyword or clear your stage filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("all");
              setSearchQuery("");
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
          >
            Reset filters
          </button>
        </section>
      ) : (
        <div className="space-y-3.5">
          {filteredApplications.map((app) => {
            const meta = APPLICATION_STATUS_META[app.status];
            const isUpdating = updatingStatusId === app.id;
            const workTypeLabel = formatWorkTypeLabel(app.work_type);
            const hasSafeUrl = Boolean(app.job_url && isSafeJobUrl(app.job_url));
            const reminderDate = app.next_reminder_at
              ? new Date(app.next_reminder_at)
              : null;
            const isReminderOverdue =
              reminderDate !== null &&
              !Number.isNaN(reminderDate.getTime()) &&
              reminderDate.getTime() < renderedAt &&
              app.status !== "rejected" &&
              app.status !== "withdrawn";

            return (
              <motion.article
                key={app.id}
                layout={!prefersReducedMotion}
                transition={
                  prefersReducedMotion ? { duration: 0.12 } : CARD_SPRING
                }
                className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 transition-colors hover:border-[var(--accent-border)]"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  {/* Clickable Main Info */}
                  <button
                    type="button"
                    onClick={() => setSelectedId(app.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                        />
                        <span>{meta.label}</span>
                      </span>

                      {app.next_reminder_at ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            isReminderOverdue
                              ? "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
                              : "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                          }`}
                        >
                          <Bell className="h-3 w-3" strokeWidth={2.2} />
                          <span>
                            {isReminderOverdue ? "Overdue · " : ""}
                            {formatReminderDateTime(app.next_reminder_at)}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    <h2 className="mt-2.5 truncate text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-lg">
                      {app.role_title}
                    </h2>
                    <p className="truncate text-sm font-medium text-[var(--ink-secondary)]">
                      {app.company}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--ink-muted)]">
                      {app.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>{app.location}</span>
                        </span>
                      ) : null}

                      {workTypeLabel ? (
                        <span className="inline-flex items-center gap-1">
                          <Suitcase className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>{workTypeLabel}</span>
                        </span>
                      ) : null}

                      {app.salary_range ? (
                        <span>{app.salary_range}</span>
                      ) : null}

                      {app.applied_at ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Applied {formatShortDate(app.applied_at)}</span>
                        </span>
                      ) : null}
                    </div>
                  </button>

                  {/* Right Actions */}
                  <div className="flex shrink-0 items-center gap-2">
                    {hasSafeUrl ? (
                      <a
                        href={app.job_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open job posting for ${app.role_title} at ${app.company}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
                      >
                        <OpenNewWindow
                          className="h-4 w-4"
                          strokeWidth={2}
                        />
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setSelectedId(app.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
                    >
                      <span>Details</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                {/* 1-Click Stage Transition Pills */}
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-3.5">
                  <span className="mr-1 text-[11px] font-medium text-[var(--ink-muted)]">
                    Move to:
                  </span>
                  {QUICK_TRANSITION_STATUSES.map((targetStatus) => {
                    const isCurrent = app.status === targetStatus;
                    const targetMeta = APPLICATION_STATUS_META[targetStatus];
                    return (
                      <button
                        key={targetStatus}
                        type="button"
                        disabled={isCurrent || isUpdating}
                        onClick={() =>
                          handleQuickStatusChange(app, targetStatus)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          isCurrent
                            ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-50"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${targetMeta.dotClass}`}
                        />
                        <span>{targetMeta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Add Application Modal */}
      <AddApplicationModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreated={handleCreated}
      />

      {/* Detail & Activity Drawer */}
      <ApplicationDetailDrawer
        application={selectedApplication}
        activities={
          selectedApplication
            ? (activitiesByAppId[selectedApplication.id] ?? [])
            : []
        }
        onClose={() => setSelectedId(null)}
        onUpdated={handleUpdated}
        onDeleted={handleDeleted}
        onActivityAdded={handleActivityAdded}
      />
    </div>
  );
}
