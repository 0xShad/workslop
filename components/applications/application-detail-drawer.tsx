"use client";

import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  Calendar,
  ChatLines,
  Check,
  CheckCircle,
  OpenNewWindow,
  Plus,
  Trash,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import {
  addApplicationActivityAction,
  deleteApplicationAction,
  updateApplicationAction,
} from "@/lib/applications/actions";
import {
  addApplicationActivitySchema,
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  isSafeJobUrl,
  MANUAL_ACTIVITY_TYPES,
  updateApplicationSchema,
  WORK_TYPE_OPTIONS,
  type ApplicationActivityRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type ManualActivityType,
} from "@/lib/applications/schemas";
import {
  formatActivityTimestamp,
  toDateInputValue,
  toDateTimeLocalValue,
} from "@/components/applications/date-utils";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";

interface ApplicationDetailDrawerProps {
  application: ApplicationRecord | null;
  activities: ApplicationActivityRecord[];
  onClose: () => void;
  onUpdated: (
    application: ApplicationRecord,
    activity: ApplicationActivityRecord | null
  ) => void;
  onDeleted: (applicationId: string) => void;
  onActivityAdded: (activity: ApplicationActivityRecord) => void;
}

const SHEET_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/15 transition-colors";

const ACTIVITY_TYPE_LABELS: Record<ManualActivityType, string> = {
  note: "Note",
  interview: "Interview",
  follow_up: "Follow-up",
};

interface EditFormState {
  company: string;
  roleTitle: string;
  status: ApplicationStatus;
  location: string;
  workType: string;
  salaryRange: string;
  jobUrl: string;
  appliedAt: string;
  nextReminderAt: string;
  notes: string;
}

function toEditForm(app: ApplicationRecord): EditFormState {
  return {
    company: app.company,
    roleTitle: app.role_title,
    status: app.status,
    location: app.location,
    workType: app.work_type,
    salaryRange: app.salary_range,
    jobUrl: app.job_url,
    appliedAt: toDateInputValue(app.applied_at),
    nextReminderAt: toDateTimeLocalValue(app.next_reminder_at),
    notes: app.notes,
  };
}

interface DrawerContentProps {
  application: ApplicationRecord;
  activities: ApplicationActivityRecord[];
  onClose: () => void;
  onUpdated: (
    application: ApplicationRecord,
    activity: ApplicationActivityRecord | null
  ) => void;
  onDeleted: (applicationId: string) => void;
  onActivityAdded: (activity: ApplicationActivityRecord) => void;
}

function ApplicationDetailDrawerContent({
  application,
  activities,
  onClose,
  onUpdated,
  onDeleted,
  onActivityAdded,
}: DrawerContentProps) {
  const prefersReducedMotion = useReducedMotion();
  const [form, setForm] = useState<EditFormState>(() =>
    toEditForm(application)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [activityType, setActivityType] = useState<ManualActivityType>("note");
  const [activityNote, setActivityNote] = useState("");
  const [activityError, setActivityError] = useState<string | null>(null);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isSaving, startSaveTransition] = useTransition();
  const [isLogging, startLogTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const saveFeedback = useActionFeedback();
  const logFeedback = useActionFeedback();
  const deleteFeedback = useActionFeedback();

  const isBusy = isSaving || isLogging || isDeleting;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isBusy) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isBusy, onClose]);

  const updateField = <K extends keyof EditFormState>(
    key: K,
    value: EditFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (saveError) setSaveError(null);
    if (saveSuccess) setSaveSuccess(null);
  };

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    const payload = {
      company: form.company,
      roleTitle: form.roleTitle,
      status: form.status,
      location: form.location,
      workType: form.workType,
      salaryRange: form.salaryRange,
      jobUrl: form.jobUrl,
      appliedAt: form.appliedAt ? form.appliedAt : null,
      nextReminderAt: form.nextReminderAt
        ? new Date(form.nextReminderAt).toISOString()
        : null,
      notes: form.notes,
    };

    const parsed = updateApplicationSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setSaveError(
        parsed.error.issues[0]?.message ?? "Please fix the highlighted fields."
      );
      saveFeedback.setError();
      return;
    }

    saveFeedback.setLoading();
    startSaveTransition(async () => {
      const result = await updateApplicationAction(application.id, payload);
      if (!result.ok) {
        setSaveError(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        saveFeedback.setError();
        return;
      }

      onUpdated(result.application, result.activity);
      setSaveSuccess("Changes saved.");
      saveFeedback.setSuccess();
    });
  };

  const handleAddActivity = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActivityError(null);

    const payload = {
      applicationId: application.id,
      type: activityType,
      note: activityNote,
    };

    const parsed = addApplicationActivitySchema.safeParse(payload);
    if (!parsed.success) {
      setActivityError(
        parsed.error.issues[0]?.message ?? "Please write a short note."
      );
      logFeedback.setError();
      return;
    }

    logFeedback.setLoading();
    startLogTransition(async () => {
      const result = await addApplicationActivityAction(payload);
      if (!result.ok) {
        setActivityError(result.error);
        logFeedback.setError();
        return;
      }

      setActivityNote("");
      onActivityAdded(result.activity);
      logFeedback.setSuccess();
    });
  };

  const handleDelete = () => {
    setDeleteError(null);
    deleteFeedback.setLoading();

    startDeleteTransition(async () => {
      const result = await deleteApplicationAction(application.id);
      if (!result.ok) {
        setDeleteError(result.error);
        deleteFeedback.setError();
        return;
      }
      deleteFeedback.setSuccess(500);
      window.setTimeout(() => {
        onDeleted(application.id);
        onClose();
      }, 450);
    });
  };

  const hasSafeExternalUrl = Boolean(
    application.job_url && isSafeJobUrl(application.job_url)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-drawer-title"
      className="fixed inset-0 z-50 flex justify-end"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => {
          if (!isBusy) onClose();
        }}
        className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-xs"
        aria-hidden="true"
      />

      <motion.aside
        initial={
          prefersReducedMotion ? { opacity: 0 } : { x: "100%", opacity: 0.9 }
        }
        animate={prefersReducedMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
        exit={
          prefersReducedMotion ? { opacity: 0 } : { x: "100%", opacity: 0.9 }
        }
        transition={prefersReducedMotion ? { duration: 0.16 } : SHEET_SPRING}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[var(--border-hairline)] bg-[var(--surface-elevated)]"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        {/* Sticky Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              {application.company}
            </p>
            <h2
              id="application-drawer-title"
              className="mt-0.5 truncate text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
            >
              {application.role_title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {hasSafeExternalUrl ? (
              <a
                href={application.job_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open job posting in new tab"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
              >
                <OpenNewWindow className="h-3.5 w-3.5" strokeWidth={2.1} />
                <span className="hidden sm:inline">Job post</span>
              </a>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Close details"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] disabled:opacity-50"
            >
              <Xmark className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Edit Form */}
          <form onSubmit={handleSave} noValidate className="space-y-4">
            {saveError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--status-danger)]"
              >
                <WarningTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={2}
                />
                <span>{saveError}</span>
              </div>
            ) : null}

            {saveSuccess ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-2xl border border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] px-4 py-2.5 text-xs font-semibold text-[var(--status-positive)]"
              >
                <CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>{saveSuccess}</span>
              </div>
            ) : null}

            {/* Stage Pills */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                Pipeline stage
              </span>
              <div className="flex flex-wrap gap-1.5">
                {APPLICATION_STATUSES.map((status) => {
                  const active = form.status === status;
                  const meta = APPLICATION_STATUS_META[status];
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateField("status", status)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--ink-inverse)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? "bg-white" : meta.dotClass
                        }`}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-company"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Company
                </label>
                <input
                  id="edit-company"
                  type="text"
                  value={form.company}
                  onChange={(e) => updateField("company", e.target.value)}
                  className={INPUT_CLASS}
                />
                {fieldErrors.company ? (
                  <p className="mt-1 text-xs text-[var(--status-danger)]">
                    {fieldErrors.company}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="edit-role"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Role title
                </label>
                <input
                  id="edit-role"
                  type="text"
                  value={form.roleTitle}
                  onChange={(e) => updateField("roleTitle", e.target.value)}
                  className={INPUT_CLASS}
                />
                {fieldErrors.roleTitle ? (
                  <p className="mt-1 text-xs text-[var(--status-danger)]">
                    {fieldErrors.roleTitle}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-location"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Location
                </label>
                <input
                  id="edit-location"
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="e.g. Makati / Remote"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-work-type"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Work setup
                </label>
                <select
                  id="edit-work-type"
                  value={form.workType}
                  onChange={(e) => updateField("workType", e.target.value)}
                  className={INPUT_CLASS}
                >
                  {WORK_TYPE_OPTIONS.map((option) => (
                    <option key={option.id || "none"} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-salary"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Allowance / Salary
                </label>
                <input
                  id="edit-salary"
                  type="text"
                  value={form.salaryRange}
                  onChange={(e) => updateField("salaryRange", e.target.value)}
                  placeholder="e.g. PHP 30,000"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-job-url"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Job posting URL
                </label>
                <input
                  id="edit-job-url"
                  type="url"
                  value={form.jobUrl}
                  onChange={(e) => updateField("jobUrl", e.target.value)}
                  placeholder="https://..."
                  className={INPUT_CLASS}
                />
                {fieldErrors.jobUrl ? (
                  <p className="mt-1 text-xs text-[var(--status-danger)]">
                    {fieldErrors.jobUrl}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-applied-at"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Date applied
                </label>
                <input
                  id="edit-applied-at"
                  type="date"
                  value={form.appliedAt}
                  onChange={(e) => updateField("appliedAt", e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="edit-reminder-at"
                    className="text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Next reminder
                  </label>
                  {form.nextReminderAt ? (
                    <button
                      type="button"
                      onClick={() => updateField("nextReminderAt", "")}
                      className="text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
                <input
                  id="edit-reminder-at"
                  type="datetime-local"
                  value={form.nextReminderAt}
                  onChange={(e) =>
                    updateField("nextReminderAt", e.target.value)
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-notes"
                className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Notes
              </label>
              <textarea
                id="edit-notes"
                rows={4}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Interview prep, recruiter contacts, or key requirements..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end">
              <ActionButton
                type="submit"
                status={saveFeedback.status}
                loading={isSaving}
                idleIcon={<Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />}
                loadingLabel="Saving..."
                successLabel="Saved"
                errorLabel="Failed"
                className="rounded-full bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                Save changes
              </ActionButton>
            </div>
          </form>

          {/* Activity Timeline Section */}
          <section
            aria-labelledby="activity-timeline-heading"
            className="border-t border-[var(--border-hairline)] pt-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                  History
                </p>
                <h3
                  id="activity-timeline-heading"
                  className="mt-0.5 text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
                >
                  Activity Timeline
                </h3>
              </div>
              <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                {activities.length}
              </span>
            </div>

            {/* Add Activity Note Form */}
            <form
              onSubmit={handleAddActivity}
              noValidate
              className="mt-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-3.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {MANUAL_ACTIVITY_TYPES.map((type) => {
                  const active = activityType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      data-cuelume-select=""
                      onClick={() => setActivityType(type)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? "bg-[var(--accent-primary)] text-[var(--ink-inverse)]"
                          : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {ACTIVITY_TYPE_LABELS[type]}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={activityNote}
                  onChange={(e) => {
                    setActivityNote(e.target.value);
                    if (activityError) setActivityError(null);
                  }}
                  placeholder="Log an interview round, follow-up email, or recruiter update..."
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <ActionButton
                  type="submit"
                  status={logFeedback.status}
                  loading={isLogging}
                  idleIcon={<Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />}
                  loadingLabel="Adding..."
                  successLabel="Logged"
                  errorLabel="Failed"
                  className="shrink-0 rounded-xl bg-[var(--ink-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-50"
                >
                  Log note
                </ActionButton>
              </div>

              {activityError ? (
                <p className="mt-1.5 text-xs text-[var(--status-danger)]">
                  {activityError}
                </p>
              ) : null}
            </form>

            {/* Activity Feed */}
            {activities.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--ink-muted)]">
                No activity recorded yet. Status changes and notes will appear
                here automatically.
              </p>
            ) : (
              <ol className="mt-4 space-y-2.5">
                {activities.map((item) => {
                  const icon =
                    item.type === "interview" ? (
                      <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : item.type === "follow_up" ? (
                      <Bell className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : (
                      <ChatLines className="h-3.5 w-3.5" strokeWidth={2} />
                    );

                  return (
                    <li
                      key={item.id}
                      className="flex items-start gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)]/60 px-3.5 py-2.5"
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        {icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[var(--ink-primary)]">
                          {item.note}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                          {formatActivityTimestamp(item.created_at)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* Danger Zone */}
          <section className="border-t border-[var(--border-hairline)] pt-5">
            {deleteError ? (
              <p className="mb-2 text-xs text-[var(--status-danger)]">
                {deleteError}
              </p>
            ) : null}

            {confirmingDelete ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-4 py-3">
                <p className="text-xs font-semibold text-[var(--status-danger)]">
                  Permanently remove this application and its timeline?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-cuelume-close=""
                    onClick={() => setConfirmingDelete(false)}
                    disabled={isDeleting}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Cancel
                  </button>
                  <ActionButton
                    type="button"
                    onClick={handleDelete}
                    status={deleteFeedback.status}
                    loading={isDeleting}
                    idleIcon={<Trash className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />}
                    loadingLabel="Deleting..."
                    successLabel="Deleted"
                    errorLabel="Failed"
                    className="rounded-full bg-[var(--status-danger)] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    Confirm delete
                  </ActionButton>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--status-danger)] hover:underline"
              >
                <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Delete application</span>
              </button>
            )}
          </section>
        </div>
      </motion.aside>
    </div>
  );
}

export function ApplicationDetailDrawer({
  application,
  activities,
  onClose,
  onUpdated,
  onDeleted,
  onActivityAdded,
}: ApplicationDetailDrawerProps) {
  return (
    <AnimatePresence>
      {application ? (
        <ApplicationDetailDrawerContent
          key={`${application.id}-${application.updated_at}`}
          application={application}
          activities={activities}
          onClose={onClose}
          onUpdated={onUpdated}
          onDeleted={onDeleted}
          onActivityAdded={onActivityAdded}
        />
      ) : null}
    </AnimatePresence>
  );
}
