"use client";

import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus, WarningTriangle, Xmark } from "iconoir-react";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { createApplicationAction } from "@/lib/applications/actions";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  createApplicationSchema,
  WORK_TYPE_OPTIONS,
  type ApplicationActivityRecord,
  type ApplicationRecord,
  type ApplicationStatus,
} from "@/lib/applications/schemas";

interface AddApplicationModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (
    application: ApplicationRecord,
    activity: ApplicationActivityRecord | null
  ) => void;
}

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

interface FormState {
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

const INITIAL_FORM: FormState = {
  company: "",
  roleTitle: "",
  status: "saved",
  location: "",
  workType: "",
  salaryRange: "",
  jobUrl: "",
  appliedAt: "",
  nextReminderAt: "",
  notes: "",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/15 transition-colors";

export function AddApplicationModal({
  open,
  onClose,
  onCreated,
}: AddApplicationModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const submitFeedback = useActionFeedback();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) {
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
  }, [open, isPending, onClose]);

  const updateField = <K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const handleClose = () => {
    if (isPending) return;
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setFormError(null);
    onClose();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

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

    const parsed = createApplicationSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError(
        parsed.error.issues[0]?.message ??
          "Please fix the highlighted fields."
      );
      submitFeedback.setError();
      return;
    }

    submitFeedback.setLoading();
    startTransition(async () => {
      const result = await createApplicationAction(payload);
      if (!result.ok) {
        setFormError(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        submitFeedback.setError();
        return;
      }

      submitFeedback.setSuccess(500);
      window.setTimeout(() => {
        setForm(INITIAL_FORM);
        setFieldErrors({});
        setFormError(null);
        onCreated(result.application, result.activity);
        onClose();
      }, 450);
    });
  };

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-application-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.98 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.98 }
            }
            transition={
              prefersReducedMotion ? { duration: 0.16 } : MODAL_SPRING
            }
            className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[26px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] sm:rounded-[26px]"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                  New entry
                </p>
                <h2
                  id="add-application-modal-title"
                  className="mt-0.5 text-lg font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
                >
                  Add Application
                </h2>
              </div>
              <button
                type="button"
                data-cuelume-close=""
                onClick={handleClose}
                disabled={isPending}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] disabled:opacity-50"
              >
                <Xmark className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            {/* Form Body */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-1 flex-col overflow-y-auto"
            >
              <div className="space-y-4 px-5 py-5 sm:px-6">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--status-danger)]"
                  >
                    <WarningTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={2}
                    />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-company"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Company <span className="text-[var(--status-danger)]">*</span>
                    </label>
                    <input
                      id="add-company"
                      type="text"
                      required
                      value={form.company}
                      onChange={(e) => updateField("company", e.target.value)}
                      placeholder="e.g. GCash, Maya, Canva"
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
                      htmlFor="add-role"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Role title <span className="text-[var(--status-danger)]">*</span>
                    </label>
                    <input
                      id="add-role"
                      type="text"
                      required
                      value={form.roleTitle}
                      onChange={(e) => updateField("roleTitle", e.target.value)}
                      placeholder="e.g. Software Engineering Intern"
                      className={INPUT_CLASS}
                    />
                    {fieldErrors.roleTitle ? (
                      <p className="mt-1 text-xs text-[var(--status-danger)]">
                        {fieldErrors.roleTitle}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Stage Pills */}
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                    Current stage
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-location"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Location
                    </label>
                    <input
                      id="add-location"
                      type="text"
                      value={form.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      placeholder="e.g. BGC, Taguig / Remote"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-work-type"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Work setup
                    </label>
                    <select
                      id="add-work-type"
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-salary"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Allowance / Salary range
                    </label>
                    <input
                      id="add-salary"
                      type="text"
                      value={form.salaryRange}
                      onChange={(e) =>
                        updateField("salaryRange", e.target.value)
                      }
                      placeholder="e.g. PHP 25,000 - 35,000"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-job-url"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Job posting URL
                    </label>
                    <input
                      id="add-job-url"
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-applied-at"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Date applied
                    </label>
                    <input
                      id="add-applied-at"
                      type="date"
                      value={form.appliedAt}
                      onChange={(e) => updateField("appliedAt", e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-reminder-at"
                      className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Next interview / follow-up reminder
                    </label>
                    <input
                      id="add-reminder-at"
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
                    htmlFor="add-notes"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Notes
                  </label>
                  <textarea
                    id="add-notes"
                    rows={3}
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    placeholder="Referral contact, interview prep topics, or key role requirements..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] bg-[var(--surface-cream)]/60 px-5 py-4 sm:px-6">
                <button
                  type="button"
                  data-cuelume-close=""
                  onClick={handleClose}
                  disabled={isPending}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] disabled:opacity-50"
                >
                  Cancel
                </button>
                <ActionButton
                  type="submit"
                  status={submitFeedback.status}
                  loading={isPending}
                  idleIcon={<Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />}
                  loadingLabel="Saving..."
                  successLabel="Added"
                  errorLabel="Failed"
                  className="rounded-full bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  Save Application
                </ActionButton>
              </div>
            </form>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
