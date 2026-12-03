"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  CloudUpload,
  Copy,
  EditPencil,
  Page,
  Plus,
  Star,
  StarSolid,
  Trash,
  WarningCircle,
  Xmark,
} from "iconoir-react";
import {
  createResumeAction,
  deleteResumeAction,
  duplicateResumeAction,
  setPrimaryResumeAction,
} from "@/lib/resumes/actions";
import {
  RESUME_TEMPLATE_OPTIONS,
  type ResumeRecord,
  type ResumeTemplateKey,
} from "@/lib/resumes/schema";
import { ResumeHubTabs } from "@/components/studio/resume-hub-tabs";
import { UploadCvModal } from "@/components/resumes/upload-cv-modal";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { playCue } from "@/lib/sound/cuelume";

interface ResumesLibraryProps {
  initialResumes: ResumeRecord[];
  defaultTargetRole: string;
  profileFullName: string;
  profileSkillsCount: number;
  profileExperienceCount: number;
}

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

function formatUpdatedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ResumesLibrary({
  initialResumes,
  defaultTargetRole,
  profileFullName,
  profileSkillsCount,
  profileExperienceCount,
}: ResumesLibraryProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [resumes, setResumes] = useState<ResumeRecord[]>(initialResumes);
  const [createOpen, setCreateOpen] = useState(false);
  const [uploadCvOpen, setUploadCvOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResumeRecord | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<"duplicate" | "primary" | null>(null);
  const [isCreating, startCreateTransition] = useTransition();
  const [isMutating, startMutateTransition] = useTransition();
  const deleteFeedback = useActionFeedback();

  const suggestedTitle = defaultTargetRole
    ? `${defaultTargetRole} Resume`
    : profileFullName
      ? `${profileFullName} — Resume`
      : "General Resume";

  const [newTitle, setNewTitle] = useState(suggestedTitle);
  const [newTargetRole, setNewTargetRole] = useState(defaultTargetRole);
  const [newTemplate, setNewTemplate] =
    useState<ResumeTemplateKey>("clean-ats");
  const [formError, setFormError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!createOpen && !deleteTarget) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCreateOpen(false);
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createOpen, deleteTarget]);

  const openCreateModal = () => {
    setNewTitle(suggestedTitle);
    setNewTargetRole(defaultTargetRole);
    setNewTemplate("clean-ats");
    setFormError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    startCreateTransition(async () => {
      const result = await createResumeAction({
        title: newTitle,
        targetRole: newTargetRole,
        templateKey: newTemplate,
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setResumes((prev) => [result.resume, ...prev]);
      setCreateOpen(false);
      router.push(`/app/resumes/${result.resume.id}`);
    });
  };

  const handleDuplicate = (resume: ResumeRecord) => {
    setPendingId(resume.id);
    setPendingAction("duplicate");
    startMutateTransition(async () => {
      const result = await duplicateResumeAction(resume.id);
      setPendingId(null);
      setPendingAction(null);

      if (!result.ok) {
        playCue("error");
        setToast({ kind: "error", message: result.error });
        return;
      }

      playCue("success");
      setResumes((prev) => [result.resume, ...prev]);
      setToast({
        kind: "success",
        message: `Duplicated "${resume.title}".`,
      });
    });
  };

  const handleSetPrimary = (resume: ResumeRecord) => {
    setPendingId(resume.id);
    setPendingAction("primary");
    startMutateTransition(async () => {
      const result = await setPrimaryResumeAction(resume.id);
      setPendingId(null);
      setPendingAction(null);

      if (!result.ok) {
        playCue("error");
        setToast({ kind: "error", message: result.error });
        return;
      }

      playCue("success");
      setResumes((prev) =>
        prev
          .map((item) => ({
            ...item,
            is_primary: item.id === result.resume.id,
          }))
          .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
      );
      setToast({
        kind: "success",
        message: `"${resume.title}" is now your primary resume.`,
      });
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setPendingId(target.id);
    deleteFeedback.setLoading();

    startMutateTransition(async () => {
      const result = await deleteResumeAction(target.id);
      setPendingId(null);

      if (!result.ok) {
        deleteFeedback.setError();
        setToast({ kind: "error", message: result.error });
        return;
      }

      deleteFeedback.setSuccess(500);
      window.setTimeout(() => {
        setDeleteTarget(null);
        setResumes((prev) => prev.filter((item) => item.id !== target.id));
        setToast({
          kind: "success",
          message: `Deleted "${target.title}".`,
        });
      }, 450);
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Editorial Header matching Home & Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            AI resume
          </h1>
          <p className="max-w-xl text-sm text-[var(--ink-muted)]">
            Every resume starts from your verified profile (
            {profileExperienceCount}{" "}
            {profileExperienceCount === 1 ? "experience" : "experiences"},{" "}
            {profileSkillsCount} {profileSkillsCount === 1 ? "skill" : "skills"}
            ). Export crisp ATS PDFs anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-cuelume-open=""
            onClick={() => setUploadCvOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
          >
            <CloudUpload className="h-4 w-4" strokeWidth={2} />
            <span>Upload CV (PDF)</span>
          </button>
          <button
            type="button"
            data-cuelume-open=""
            onClick={openCreateModal}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            <span>New resume</span>
          </button>
        </div>
      </div>

      {/* Unified AI Tailor | My Resumes Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ResumeHubTabs active="resumes" />
      </div>

      {/* Empty State or Warm Cream Library Container */}
      {resumes.length === 0 ? (
        <div className="rounded-[22px] bg-[var(--surface-cream)] px-6 py-14 text-center sm:px-10 sm:py-16">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)]">
            <Page className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Create your first truthful resume
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--ink-muted)]">
            We&apos;ll pre-fill your contact info, education, projects,
            internships, and skills straight from your profile — no fake
            placeholders, ready for PDF export.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-11 items-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              <span>Create Resume from Profile</span>
            </button>
            <Link
              href="/app/profile"
              className="inline-flex h-11 items-center rounded-[12px] bg-[var(--surface-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
            >
              Review Profile first
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 rounded-[22px] bg-[var(--surface-cream)] p-4 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((resume) => {
            const busy = isMutating && pendingId === resume.id;
            const expCount = resume.content.experience.length;
            const skillsCount = resume.content.skills.length;

            return (
              <article
                key={resume.id}
                className="flex flex-col justify-between rounded-[18px] bg-[var(--surface-elevated)] p-5 transition-all hover:ring-1 hover:ring-[var(--border-strong)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {resume.is_primary ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#dff3e7] px-2.5 py-0.5 text-[11px] font-semibold text-[#17643a]">
                          <StarSolid className="h-3 w-3 text-[#34a45d]" />
                          Primary
                        </span>
                      ) : null}
                      <span className="rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                        {resume.template_key === "modern-minimal"
                          ? "Modern Minimal"
                          : "Clean ATS"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(resume)}
                      disabled={busy}
                      aria-label={`Delete ${resume.title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] disabled:opacity-50"
                    >
                      <Trash className="h-4 w-4" strokeWidth={1.9} />
                    </button>
                  </div>

                  <Link
                    href={`/app/resumes/${resume.id}`}
                    className="mt-3 block group"
                  >
                    <h2 className="line-clamp-2 text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                      {resume.title}
                    </h2>
                  </Link>

                  <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">
                    {resume.target_role || "General target role"}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)]">
                    <span>
                      {expCount} {expCount === 1 ? "entry" : "entries"}
                    </span>
                    <span aria-hidden="true" className="text-[var(--ink-tertiary)]">
                      ·
                    </span>
                    <span>
                      {skillsCount} {skillsCount === 1 ? "skill" : "skills"}
                    </span>
                    <span aria-hidden="true" className="text-[var(--ink-tertiary)]">
                      ·
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      Updated {formatUpdatedDate(resume.updated_at)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-4">
                  <Link
                    href={`/app/resumes/${resume.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                  >
                    <EditPencil className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Open Editor</span>
                  </Link>

                  <ActionButton
                    type="button"
                    iconOnly
                    loading={busy && pendingAction === "duplicate"}
                    disabled={busy}
                    onClick={() => handleDuplicate(resume)}
                    idleIcon={<Copy className="h-3.5 w-3.5" strokeWidth={2} />}
                    title="Duplicate resume"
                    aria-label={`Duplicate ${resume.title}`}
                    className="h-8 w-8 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-50"
                  />

                  {!resume.is_primary ? (
                    <ActionButton
                      type="button"
                      iconOnly
                      loading={busy && pendingAction === "primary"}
                      disabled={busy}
                      onClick={() => handleSetPrimary(resume)}
                      idleIcon={<Star className="h-3.5 w-3.5" strokeWidth={2} />}
                      title="Set as primary resume"
                      aria-label={`Set ${resume.title} as primary`}
                      className="h-8 w-8 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] disabled:opacity-50"
                    />
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Resume Modal */}
      <AnimatePresence>
        {createOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setCreateOpen(false)}
              className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-[2px]"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-resume-heading"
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
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              transition={
                prefersReducedMotion ? { duration: 0.14 } : MODAL_SPRING
              }
              style={{ boxShadow: "var(--shadow-modal)" }}
              className="relative z-10 w-full max-w-md rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="create-resume-heading"
                    className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
                  >
                    New resume
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Pre-filled with your real Student Profile data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  aria-label="Close modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="new-resume-title"
                    className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Resume title
                  </label>
                  <input
                    id="new-resume-title"
                    type="text"
                    required
                    maxLength={120}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Frontend Intern — 2026"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-resume-role"
                    className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Target role (optional)
                  </label>
                  <input
                    id="new-resume-role"
                    type="text"
                    maxLength={120}
                    value={newTargetRole}
                    onChange={(e) => setNewTargetRole(e.target.value)}
                    placeholder="e.g. Software Engineer Intern"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                    Template
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {RESUME_TEMPLATE_OPTIONS.map((tpl) => {
                      const active = newTemplate === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setNewTemplate(tpl.id)}
                          className={`rounded-2xl border p-3 text-left transition-colors ${
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface-cream)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <p className="text-xs font-semibold text-[var(--ink-primary)]">
                            {tpl.label}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                            {tpl.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError ? (
                  <p className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3 py-2 text-xs font-medium text-[var(--status-danger)]">
                    {formError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="rounded-full border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-cream)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="rounded-full bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                  >
                    {isCreating ? "Creating…" : "Create & Open"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDeleteTarget(null)}
              className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-[2px]"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-resume-heading"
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
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              transition={
                prefersReducedMotion ? { duration: 0.14 } : MODAL_SPRING
              }
              style={{ boxShadow: "var(--shadow-modal)" }}
              className="relative z-10 w-full max-w-sm rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
            >
              <h2
                id="delete-resume-heading"
                className="text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
              >
                Delete resume?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                This will permanently remove{" "}
                <span className="font-semibold text-[var(--ink-primary)]">
                  &ldquo;{deleteTarget.title}&rdquo;
                </span>
                . Your Student Profile data will remain untouched.
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  data-cuelume-close=""
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-full border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-cream)]"
                >
                  Cancel
                </button>
                <ActionButton
                  type="button"
                  onClick={handleConfirmDelete}
                  status={deleteFeedback.status}
                  loading={isMutating}
                  idleIcon={<Trash className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />}
                  loadingLabel="Deleting…"
                  successLabel="Deleted"
                  errorLabel="Failed"
                  className="rounded-full bg-[var(--status-danger)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  Delete
                </ActionButton>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            role="status"
            aria-live="polite"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={
              prefersReducedMotion ? { duration: 0.14 } : MODAL_SPRING
            }
            style={{ boxShadow: "var(--shadow-modal)" }}
            className={`fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold sm:right-6 sm:bottom-6 ${
              toast.kind === "success"
                ? "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--status-positive)]"
                : "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
            }`}
          >
            {toast.kind === "success" ? (
              <Check className="h-4 w-4 shrink-0" strokeWidth={2.3} />
            ) : (
              <WarningCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <UploadCvModal
        open={uploadCvOpen}
        onClose={() => setUploadCvOpen(false)}
        onResumeCreated={(created) => {
          setResumes((prev) => [created, ...prev]);
          setToast({
            kind: "success",
            message: `Imported CV and created "${created.title}".`,
          });
        }}
      />
    </div>
  );
}
