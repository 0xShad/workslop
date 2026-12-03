"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle,
  KanbanBoard,
  List,
  MapPin,
  NavArrowDown,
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

type TrackerViewMode = "board" | "list";

const SPRING_SNAPPY = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

const KANBAN_COLUMNS: ReadonlyArray<{
  status: ApplicationStatus;
  label: string;
  dotColor: string;
  accentBg: string;
}> = [
  {
    status: "saved",
    label: "Saved",
    dotColor: "#747574",
    accentBg: "bg-[#e8e7e2] dark:bg-[#2c2c2e]",
  },
  {
    status: "applied",
    label: "Applied",
    dotColor: "#3b82f6",
    accentBg: "bg-[#e8f0fe] dark:bg-[#1e2a45]",
  },
  {
    status: "interview",
    label: "Interview",
    dotColor: "#9333ea",
    accentBg: "bg-[#f3e8ff] dark:bg-[#2d1e40]",
  },
  {
    status: "offer",
    label: "Offer",
    dotColor: "#34a45d",
    accentBg: "bg-[#dff3e7] dark:bg-[#163322]",
  },
  {
    status: "rejected",
    label: "Rejected",
    dotColor: "#ef4444",
    accentBg: "bg-[#fee2e2] dark:bg-[#3b1c1c]",
  },
];

const QUICK_TRANSITION_STATUSES: ReadonlyArray<ApplicationStatus> = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
];

function getCompanyInitials(company: string): string {
  const parts = company.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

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

  const [viewMode, setViewMode] = useState<TrackerViewMode>("board");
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

  // Drag-and-drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] =
    useState<ApplicationStatus | null>(null);
  const [withdrawnOpen, setWithdrawnOpen] = useState(false);

  const [bannerError, setBannerError] = useState<string | null>(
    initialLoadError
  );
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [renderedAt] = useState<number>(() => Date.now());
  const [, startStatusTransition] = useTransition();

  useEffect(() => {
    if (!bannerSuccess) return;
    const timer = window.setTimeout(() => setBannerSuccess(null), 3200);
    return () => window.clearTimeout(timer);
  }, [bannerSuccess]);

  const summary = useMemo(
    () => summarizeApplications(applications),
    [applications]
  );

  // For Kanban board: filter by search query only (columns partition by status)
  const searchFilteredApplications = useMemo(
    () =>
      filterApplications(applications, {
        status: "all",
        query: searchQuery,
      }),
    [applications, searchQuery]
  );

  // For List view: filter by both status pill and search query
  const listFilteredApplications = useMemo(
    () =>
      filterApplications(applications, {
        status: statusFilter,
        query: searchQuery,
      }),
    [applications, statusFilter, searchQuery]
  );

  const appsByStatus = useMemo(() => {
    const grouped: Record<ApplicationStatus, ApplicationRecord[]> = {
      saved: [],
      applied: [],
      interview: [],
      offer: [],
      rejected: [],
      withdrawn: [],
    };
    for (const app of searchFilteredApplications) {
      grouped[app.status].push(app);
    }
    return grouped;
  }, [searchFilteredApplications]);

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

  const handleStatusMove = (
    application: ApplicationRecord,
    nextStatus: ApplicationStatus
  ) => {
    if (application.status === nextStatus) return;

    const previousSnapshot = applications;
    setBannerError(null);
    setUpdatingStatusId(application.id);

    // Optimistic update so drag-and-drop feels instantaneous
    setApplications((prev) =>
      prev.map((item) =>
        item.id === application.id ? { ...item, status: nextStatus } : item
      )
    );

    startStatusTransition(async () => {
      const result = await updateApplicationStatusAction({
        id: application.id,
        status: nextStatus,
      });

      setUpdatingStatusId(null);

      if (!result.ok) {
        setApplications(previousSnapshot);
        setBannerError(result.error);
        return;
      }

      handleUpdated(result.application, result.activity);
      setBannerSuccess(
        `${application.company} moved to ${APPLICATION_STATUS_META[nextStatus].label}.`
      );
    });
  };

  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    appId: string
  ) => {
    setDraggingId(appId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", appId);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStatus(null);
  };

  const handleColumnDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    status: ApplicationStatus
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleColumnDragLeave = (
    event: React.DragEvent<HTMLDivElement>,
    status: ApplicationStatus
  ) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      if (dragOverStatus === status) {
        setDragOverStatus(null);
      }
    }
  };

  const handleColumnDrop = (
    event: React.DragEvent<HTMLDivElement>,
    targetStatus: ApplicationStatus
  ) => {
    event.preventDefault();
    const droppedId = event.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    setDragOverStatus(null);

    if (!droppedId) return;
    const app = applications.find((item) => item.id === droppedId);
    if (!app || app.status === targetStatus) return;

    handleStatusMove(app, targetStatus);
  };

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

  const withdrawnApps = appsByStatus.withdrawn;

  return (
    <div className="space-y-6 pb-12">
      {/* Editorial Header matching Figma Home & Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            Applications
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Drag cards between stages to update your pipeline in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 sm:self-auto"
        >
          <Plus className="h-4 w-4" strokeWidth={2.3} />
          <span>Add application</span>
        </button>
      </div>

      {/* Controls Bar: Segmented View Switcher + Search + Quick Stats */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {/* Board / List Segmented Pill */}
          <div
            role="tablist"
            aria-label="Application view mode"
            className="inline-flex rounded-full bg-[var(--surface-cream)] p-1.5"
          >
            {(
              [
                { id: "board", label: "Board", icon: KanbanBoard },
                { id: "list", label: "List", icon: List },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setViewMode(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "text-[var(--ink-primary)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="apps-view-pill"
                      transition={
                        prefersReducedMotion ? { duration: 0 } : SPRING_SNAPPY
                      }
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-xs"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={2} />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Pipeline Quick Counter Pill */}
          <div className="hidden items-center gap-3 rounded-full bg-[var(--surface-cream)] px-4 py-2 text-xs font-medium text-[var(--ink-muted)] sm:inline-flex">
            <span>
              Total{" "}
              <strong className="font-mono font-semibold text-[var(--ink-primary)]">
                {summary.total}
              </strong>
            </span>
            <span className="h-3 w-px bg-[var(--border-hairline)]" />
            <span>
              Interviews{" "}
              <strong className="font-mono font-semibold text-[var(--ink-primary)]">
                {summary.interview}
              </strong>
            </span>
            <span className="h-3 w-px bg-[var(--border-hairline)]" />
            <span>
              Offers{" "}
              <strong className="font-mono font-semibold text-[#34a45d]">
                {summary.offer}
              </strong>
            </span>
          </div>
        </div>

        {/* Search Input on Cream Pill */}
        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={1.9}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company or role..."
            aria-label="Search applications"
            className="h-10 w-full rounded-full bg-[var(--surface-cream)] pl-10 pr-8 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ink-primary)]/20"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Feedback Banners */}
      <AnimatePresence>
        {bannerError ? (
          <motion.div
            key="banner-error"
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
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
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={SPRING_SNAPPY}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)] shadow-lg"
          >
            <CheckCircle className="h-4 w-4 text-[#4cd07d]" strokeWidth={2.2} />
            <span>{bannerSuccess}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Main Content: Kanban Board vs List View */}
      {viewMode === "board" ? (
        <div className="space-y-5">
          {/* 5-Column Interactive Kanban Board */}
          <div className="-mx-2 overflow-x-auto px-2 pb-2">
            <div className="grid min-w-[1040px] grid-cols-5 gap-3.5">
              {KANBAN_COLUMNS.map((col) => {
                const items = appsByStatus[col.status];
                const isDropTarget = dragOverStatus === col.status;
                return (
                  <div
                    key={col.status}
                    onDragOver={(e) => handleColumnDragOver(e, col.status)}
                    onDragLeave={(e) => handleColumnDragLeave(e, col.status)}
                    onDrop={(e) => handleColumnDrop(e, col.status)}
                    aria-label={`${col.label} column (${items.length})`}
                    className={`flex min-h-[460px] flex-col rounded-[22px] bg-[var(--surface-cream)] p-3 transition-all ${
                      isDropTarget
                        ? "ring-2 ring-[var(--ink-primary)] bg-[var(--surface-stone)]/75"
                        : ""
                    }`}
                  >
                    {/* Column Header */}
                    <div className="mb-3 flex items-center justify-between gap-2 px-1.5 pt-0.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: col.dotColor }}
                          aria-hidden="true"
                        />
                        <h2 className="truncate text-sm font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                          {col.label}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--surface-elevated)] px-1.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                          {items.length}
                        </span>
                        {col.status === "saved" ? (
                          <button
                            type="button"
                            onClick={() => setAddModalOpen(true)}
                            aria-label="Add application"
                            title="Add application"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--ink-muted)] transition-colors hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverse)]"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Column Cards */}
                    <div className="flex flex-1 flex-col gap-2.5">
                      {items.length === 0 ? (
                        <div
                          className={`flex flex-1 flex-col items-center justify-center rounded-[18px] border border-dashed px-3 py-8 text-center transition-colors ${
                            isDropTarget
                              ? "border-[var(--ink-primary)] bg-[var(--surface-elevated)]/70"
                              : "border-[var(--border-strong)]/70"
                          }`}
                        >
                          <p className="text-xs font-medium text-[var(--ink-muted)]">
                            {isDropTarget
                              ? `Drop into ${col.label}`
                              : "No roles here"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--ink-tertiary)]">
                            Drag a card here
                          </p>
                        </div>
                      ) : (
                        items.map((app) => {
                          const isDragging = draggingId === app.id;
                          const isUpdating = updatingStatusId === app.id;
                          const hasReminder = Boolean(app.next_reminder_at);
                          const isReminderDue =
                            app.next_reminder_at &&
                            new Date(app.next_reminder_at).getTime() <= renderedAt;

                          return (
                            <div
                              key={app.id}
                              draggable={!isUpdating}
                              onDragStart={(e) => handleDragStart(e, app.id)}
                              onDragEnd={handleDragEnd}
                              onClick={() => setSelectedId(app.id)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  setSelectedId(app.id);
                                }
                              }}
                              className={`group cursor-grab rounded-[18px] bg-[var(--surface-elevated)] p-3.5 text-left transition-all active:cursor-grabbing ${
                                isDragging
                                  ? "scale-[0.98] opacity-45 ring-2 ring-[var(--ink-primary)]"
                                  : "hover:ring-1 hover:ring-[var(--border-strong)]"
                              } ${isUpdating ? "opacity-65" : ""}`}
                            >
                              {/* Top Row: Monogram + Title */}
                              <div className="flex items-start gap-2.5">
                                <span
                                  className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[11px] font-bold tracking-tight text-[var(--ink-primary)] ${col.accentBg}`}
                                >
                                  {getCompanyInitials(app.company)}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="line-clamp-2 text-[13px] font-semibold leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                                    {app.role_title}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs font-medium text-[var(--ink-muted)]">
                                    {app.company}
                                  </p>
                                </div>
                              </div>

                              {/* Meta Tags */}
                              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                                {app.work_type ? (
                                  <span className="rounded-full bg-[var(--surface-cream)] px-2 py-0.5 font-medium text-[var(--ink-secondary)]">
                                    {formatWorkTypeLabel(app.work_type)}
                                  </span>
                                ) : null}
                                {app.location ? (
                                  <span className="inline-flex max-w-full items-center gap-1 truncate">
                                    <MapPin
                                      className="h-3 w-3 shrink-0"
                                      strokeWidth={1.8}
                                    />
                                    <span className="truncate">
                                      {app.location}
                                    </span>
                                  </span>
                                ) : null}
                              </div>

                              {/* Footer Row: Date / Reminder */}
                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar
                                    className="h-3 w-3"
                                    strokeWidth={1.8}
                                  />
                                  <span>
                                    {formatShortDate(
                                      app.applied_at ?? app.created_at
                                    )}
                                  </span>
                                </span>

                                {hasReminder ? (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                                      isReminderDue
                                        ? "bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
                                        : "bg-[var(--surface-cream)] text-[var(--ink-secondary)]"
                                    }`}
                                  >
                                    <Bell
                                      className="h-2.5 w-2.5"
                                      strokeWidth={2}
                                    />
                                    <span>
                                      {isReminderDue ? "Due" : "Reminder"}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="opacity-0 transition-opacity group-hover:opacity-100">
                                    <ArrowRight
                                      className="h-3.5 w-3.5 text-[var(--ink-primary)]"
                                      strokeWidth={2}
                                    />
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Optional Withdrawn Collapsible Tray (also a valid drop zone) */}
          {(withdrawnApps.length > 0 || draggingId) && (
            <div
              onDragOver={(e) => handleColumnDragOver(e, "withdrawn")}
              onDragLeave={(e) => handleColumnDragLeave(e, "withdrawn")}
              onDrop={(e) => handleColumnDrop(e, "withdrawn")}
              className={`rounded-[20px] bg-[var(--surface-cream)] px-5 py-3.5 transition-all ${
                dragOverStatus === "withdrawn"
                  ? "ring-2 ring-[var(--ink-primary)] bg-[var(--surface-stone)]/75"
                  : ""
              }`}
            >
              <button
                type="button"
                onClick={() => setWithdrawnOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--ink-tertiary)]" />
                  <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Withdrawn applications
                  </span>
                  <span className="rounded-full bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
                    {withdrawnApps.length}
                  </span>
                  {draggingId ? (
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      — drop here to mark withdrawn
                    </span>
                  ) : null}
                </div>
                <NavArrowDown
                  className={`h-4 w-4 text-[var(--ink-muted)] transition-transform ${
                    withdrawnOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={2}
                />
              </button>

              {withdrawnOpen && withdrawnApps.length > 0 ? (
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {withdrawnApps.map((app) => (
                    <div
                      key={app.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, app.id)}
                      onDragEnd={handleDragEnd}
                      onClick={() => setSelectedId(app.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(app.id);
                        }
                      }}
                      className="flex cursor-grab items-center justify-between gap-3 rounded-[16px] bg-[var(--surface-elevated)] px-4 py-3 text-left hover:ring-1 hover:ring-[var(--border-strong)]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                          {app.role_title}
                        </p>
                        <p className="truncate text-[11px] text-[var(--ink-muted)]">
                          {app.company}
                        </p>
                      </div>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                        strokeWidth={2}
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : (
        /* List View (Cream Container + White Rows) */
        <div className="space-y-4">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {filterPills.map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "text-[var(--ink-inverse)]"
                      : "bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="apps-list-filter-pill"
                      transition={
                        prefersReducedMotion ? { duration: 0 } : SPRING_SNAPPY
                      }
                      className="absolute inset-0 rounded-full bg-[var(--ink-primary)]"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{pill.label}</span>
                    <span className="font-mono text-[11px] opacity-75">
                      {pill.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {applications.length === 0 ? (
            <div className="rounded-[22px] bg-[var(--surface-cream)] px-6 py-14 text-center">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
                <Suitcase className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                No applications tracked yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-[var(--ink-muted)]">
                Add your first internship or fresh-grad role to start dragging
                it across stages.
              </p>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
              >
                <Plus className="h-4 w-4" strokeWidth={2.3} />
                <span>Add your first application</span>
              </button>
            </div>
          ) : listFilteredApplications.length === 0 ? (
            <div className="rounded-[22px] bg-[var(--surface-cream)] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No applications match your filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchQuery("");
                }}
                className="mt-3 rounded-full bg-[var(--surface-elevated)] px-4 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-[22px] bg-[var(--surface-cream)] p-4">
              {listFilteredApplications.map((app) => {
                const statusMeta = APPLICATION_STATUS_META[app.status];
                const isUpdating = updatingStatusId === app.id;
                const safeUrl = isSafeJobUrl(app.job_url) ? app.job_url : null;
                const isReminderDue =
                  app.next_reminder_at &&
                  new Date(app.next_reminder_at).getTime() <= renderedAt;

                return (
                  <article
                    key={app.id}
                    className="rounded-[18px] bg-[var(--surface-elevated)] p-4 transition-all hover:ring-1 hover:ring-[var(--border-strong)] sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <button
                        type="button"
                        onClick={() => setSelectedId(app.id)}
                        className="group min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                            />
                            <span>{statusMeta.label}</span>
                          </span>
                          {app.work_type ? (
                            <span className="rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                              {formatWorkTypeLabel(app.work_type)}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="mt-2 truncate text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                          {app.role_title}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-[var(--ink-secondary)]">
                          {app.company}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-muted)]">
                          {app.location ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" strokeWidth={1.8} />
                              <span>{app.location}</span>
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>
                              {app.applied_at
                                ? `Applied ${formatShortDate(app.applied_at)}`
                                : `Added ${formatShortDate(app.created_at)}`}
                            </span>
                          </span>
                          {app.next_reminder_at ? (
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                isReminderDue
                                  ? "text-[var(--status-danger)]"
                                  : "text-[var(--ink-secondary)]"
                              }`}
                            >
                              <Bell className="h-3.5 w-3.5" strokeWidth={1.8} />
                              <span>
                                {formatReminderDateTime(app.next_reminder_at)}
                              </span>
                            </span>
                          ) : null}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-2">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open job posting for ${app.role_title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
                          >
                            <OpenNewWindow className="h-4 w-4" strokeWidth={1.9} />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setSelectedId(app.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-[12px] bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                        >
                          <span>Details</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    {/* Quick Stage Move Pills */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-3">
                      <span className="mr-1 text-[11px] font-medium text-[var(--ink-muted)]">
                        Move to:
                      </span>
                      {QUICK_TRANSITION_STATUSES.map((targetStatus) => {
                        const targetMeta = APPLICATION_STATUS_META[targetStatus];
                        const isCurrent = app.status === targetStatus;
                        return (
                          <button
                            key={targetStatus}
                            type="button"
                            disabled={isCurrent || isUpdating}
                            onClick={() => handleStatusMove(app, targetStatus)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              isCurrent
                                ? "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                                : "bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)] disabled:opacity-50"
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
                  </article>
                );
              })}
            </div>
          )}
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
