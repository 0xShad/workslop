"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CheckCircle,
  Plus,
  Suitcase,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import { createApplicationAction } from "@/lib/applications/actions";
import type { ApplicationStatus } from "@/lib/applications/schemas";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";

interface QuickLogApplicationModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_STAGES: ReadonlyArray<{
  id: ApplicationStatus;
  label: string;
  dotColor: string;
}> = [
  { id: "saved", label: "Saved", dotColor: "#747574" },
  { id: "applied", label: "Applied", dotColor: "#3b82f6" },
  { id: "interview", label: "Interview", dotColor: "#9333ea" },
  { id: "offer", label: "Offer", dotColor: "#34a45d" },
];

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

export function QuickLogApplicationModal({
  open,
  onClose,
}: QuickLogApplicationModalProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("applied");
  const [location, setLocation] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedApp, setSavedApp] = useState<{
    id: string;
    company: string;
    roleTitle: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const submitFeedback = useActionFeedback();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  function resetAndClose() {
    setError(null);
    setSavedApp(null);
    onClose();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    submitFeedback.setLoading();

    startTransition(async () => {
      const result = await createApplicationAction({
        company,
        roleTitle,
        status,
        location,
        workType: "",
        jobUrl,
        salaryRange: "",
        appliedAt: status === "applied" ? new Date().toISOString() : null,
        nextReminderAt: null,
        notes: "",
        jobId: null,
      });

      if (!result.ok) {
        setError(result.error);
        submitFeedback.setError();
        return;
      }

      submitFeedback.setSuccess(500);
      window.setTimeout(() => {
        setSavedApp({
          id: result.application.id,
          company: result.application.company,
          roleTitle: result.application.role_title,
        });
        setCompany("");
        setRoleTitle("");
        setLocation("");
        setJobUrl("");
        router.refresh();
      }, 450);
    });
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-log-app-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={MODAL_SPRING}
            className="relative z-10 w-full max-w-md rounded-[24px] bg-[var(--surface-cream)] p-6"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <button
              type="button"
              data-cuelume-close=""
              onClick={resetAndClose}
              aria-label="Close quick log modal"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <Xmark className="h-4 w-4" strokeWidth={2} />
            </button>

            <div className="mb-5 flex items-center gap-3 pr-8">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--ink-primary)] text-[var(--ink-inverse)]">
                <Suitcase className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <h2
                  id="quick-log-app-title"
                  className="text-lg font-bold tracking-[-0.025em] text-[var(--ink-primary)]"
                >
                  Quick log application
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Drops straight onto your Applications Kanban board
                </p>
              </div>
            </div>

            {savedApp ? (
              <div className="space-y-4 rounded-[18px] bg-[var(--surface-elevated)] p-5 text-center">
                <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#dff3e7] text-[#17643a]">
                  <CheckCircle className="h-6 w-6" strokeWidth={2} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    {savedApp.roleTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {savedApp.company} added to your Kanban board
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSavedApp(null)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Log another</span>
                  </button>
                  <Link
                    href={`/app/applications?selected=${encodeURIComponent(savedApp.id)}`}
                    onClick={resetAndClose}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
                  >
                    <span>View on board</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
                    Pipeline stage
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUICK_STAGES.map((stage) => {
                      const active = status === stage.id;
                      return (
                        <button
                          key={stage.id}
                          type="button"
                          data-cuelume-select=""
                          onClick={() => setStatus(stage.id)}
                          aria-pressed={active}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-[12px] px-2.5 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                              : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)]"
                          }`}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: stage.dotColor }}
                          />
                          <span>{stage.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quick-app-company"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Company
                  </label>
                  <input
                    id="quick-app-company"
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Canva Philippines, Maya, GCash"
                    className="h-11 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quick-app-role"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Role title
                  </label>
                  <input
                    id="quick-app-role"
                    type="text"
                    required
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Frontend Developer Intern"
                    className="h-11 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="quick-app-location"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Location (optional)
                    </label>
                    <input
                      id="quick-app-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="BGC / Remote"
                      className="h-10 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="quick-app-url"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Job link (optional)
                    </label>
                    <input
                      id="quick-app-url"
                      type="url"
                      value={jobUrl}
                      onChange={(e) => setJobUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-10 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
                    />
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3 py-2 text-xs font-medium text-[var(--status-danger)]"
                  >
                    <WarningTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      strokeWidth={2}
                    />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    data-cuelume-close=""
                    onClick={resetAndClose}
                    className="inline-flex h-10 items-center justify-center rounded-[12px] bg-[var(--surface-elevated)] px-4 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    Cancel
                  </button>
                  <ActionButton
                    type="submit"
                    status={submitFeedback.status}
                    loading={isPending}
                    idleIcon={<Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />}
                    loadingLabel="Saving…"
                    successLabel="Added"
                    errorLabel="Failed"
                    className="h-10 rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-60"
                  >
                    Add to board
                  </ActionButton>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
