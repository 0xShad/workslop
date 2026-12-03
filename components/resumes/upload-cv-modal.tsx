"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CheckCircle,
  CloudUpload,
  Page,
  Spark,
  Trash,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import {
  applyExtractedCvAction,
  extractCvFromPdfAction,
} from "@/lib/ai/cv-actions";
import {
  MAX_CV_PDF_BYTES,
  type ExtractedCvData,
} from "@/lib/ai/cv-schemas";
import type { ResumeRecord } from "@/lib/resumes/schema";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { playCue } from "@/lib/sound/cuelume";

interface UploadCvModalProps {
  open: boolean;
  onClose: () => void;
  onResumeCreated?: (resume: ResumeRecord) => void;
}

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadCvModal({
  open,
  onClose,
  onResumeCreated,
}: UploadCvModalProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedCvData | null>(null);
  const [resumeTitle, setResumeTitle] = useState("");
  const [updateProfile, setUpdateProfile] = useState(true);
  const [createResume, setCreateResume] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [appliedSummary, setAppliedSummary] = useState<{
    updatedProfile: boolean;
    addedExperiencesCount: number;
    createdResume: ResumeRecord | null;
  } | null>(null);

  const [isExtracting, startExtracting] = useTransition();
  const [isApplying, startApplying] = useTransition();
  const extractFeedback = useActionFeedback();
  const applyFeedback = useActionFeedback();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  function resetAll() {
    setFile(null);
    setExtracted(null);
    setResumeTitle("");
    setUpdateProfile(true);
    setCreateResume(true);
    setError(null);
    setAppliedSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleClose() {
    resetAll();
    onClose();
  }

  function handleSelectPdf(nextFile: File | null) {
    setError(null);
    if (!nextFile) {
      setFile(null);
      return;
    }

    const isPdf =
      nextFile.type === "application/pdf" ||
      nextFile.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Only PDF files (.pdf) are supported.");
      return;
    }

    if (nextFile.size > MAX_CV_PDF_BYTES) {
      setError("PDF file must be 5 MB or smaller.");
      return;
    }

    setFile(nextFile);
  }

  function handleAnalyzePdf() {
    if (!file) return;
    setError(null);
    extractFeedback.setLoading();

    const formData = new FormData();
    formData.set("file", file);

    startExtracting(async () => {
      const result = await extractCvFromPdfAction(formData);
      if (!result.ok) {
        setError(result.error);
        extractFeedback.setError();
        return;
      }

      extractFeedback.setSuccess(500);
      playCue("ready");
      setExtracted(result.extracted);
      setResumeTitle(
        result.extracted.suggestedResumeTitle ||
          (result.extracted.fullName
            ? `${result.extracted.fullName} — Imported CV`
            : "Imported CV")
      );
    });
  }

  function handleApply() {
    if (!extracted) return;
    if (!updateProfile && !createResume) {
      setError("Select at least one destination (Profile or New Resume).");
      applyFeedback.setError();
      return;
    }
    setError(null);
    applyFeedback.setLoading();

    startApplying(async () => {
      const result = await applyExtractedCvAction({
        extracted,
        updateProfile,
        createResume,
        resumeTitle,
      });

      if (!result.ok) {
        setError(result.error);
        applyFeedback.setError();
        return;
      }

      applyFeedback.setSuccess(500);
      window.setTimeout(() => {
        if (result.createdResume && onResumeCreated) {
          onResumeCreated(result.createdResume);
        }

        setAppliedSummary({
          updatedProfile: result.updatedProfile,
          addedExperiencesCount: result.addedExperiencesCount,
          createdResume: result.createdResume,
        });
        router.refresh();
      }, 450);
    });
  }

  function removeSkill(skillToRemove: string) {
    if (!extracted) return;
    setExtracted({
      ...extracted,
      skills: extracted.skills.filter((s) => s !== skillToRemove),
    });
  }

  function removeExperience(index: number) {
    if (!extracted) return;
    setExtracted({
      ...extracted,
      experiences: extracted.experiences.filter((_, i) => i !== index),
    });
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-cv-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleClose}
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
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] bg-[var(--surface-cream)] p-6 sm:p-7"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <button
              type="button"
              data-cuelume-close=""
              onClick={handleClose}
              aria-label="Close upload CV dialog"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <Xmark className="h-4 w-4" strokeWidth={2} />
            </button>

            <div className="mb-5 pr-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                PDF CV Import · Powered by Gemini
              </p>
              <h2
                id="upload-cv-modal-title"
                className="mt-0.5 text-xl font-bold tracking-[-0.025em] text-[var(--ink-primary)]"
              >
                {appliedSummary
                  ? "CV imported successfully"
                  : extracted
                    ? "Review extracted CV details"
                    : "Upload your CV (PDF)"}
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {appliedSummary
                  ? "Your details are saved and ready across workslop."
                  : extracted
                    ? "Verify what Gemini read from your PDF before applying it to your profile and resume."
                    : "Upload your PDF resume and we'll extract your education, skills, and experiences automatically — without fabricating anything."}
              </p>
            </div>

            {appliedSummary ? (
              <div className="space-y-5 rounded-[20px] bg-[var(--surface-elevated)] p-6 text-center">
                <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#dff3e7] text-[#17643a]">
                  <CheckCircle className="h-6 w-6" strokeWidth={2} />
                </span>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-[var(--ink-primary)]">
                    All set!
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {[
                      appliedSummary.updatedProfile
                        ? "Student Profile updated"
                        : null,
                      appliedSummary.addedExperiencesCount > 0
                        ? `${appliedSummary.addedExperiencesCount} ${
                            appliedSummary.addedExperiencesCount === 1
                              ? "experience"
                              : "experiences"
                          } added`
                        : null,
                      appliedSummary.createdResume
                        ? `Created "${appliedSummary.createdResume.title}"`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <Link
                    href="/app/profile"
                    onClick={handleClose}
                    className="inline-flex h-10 items-center justify-center rounded-[12px] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    View Profile
                  </Link>
                  {appliedSummary.createdResume ? (
                    <Link
                      href={`/app/resumes/${appliedSummary.createdResume.id}`}
                      onClick={handleClose}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
                    >
                      <span>Open Resume Editor</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleClose}
                      className="inline-flex h-10 items-center rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)]"
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            ) : extracted ? (
              <div className="space-y-4">
                {/* Editable Identity & Education Summary */}
                <div className="space-y-3 rounded-[18px] bg-[var(--surface-elevated)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                    Basics &amp; Education
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        Full name
                      </label>
                      <input
                        type="text"
                        value={extracted.fullName}
                        onChange={(e) =>
                          setExtracted({ ...extracted, fullName: e.target.value })
                        }
                        className="h-10 w-full rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        Location
                      </label>
                      <input
                        type="text"
                        value={extracted.location}
                        onChange={(e) =>
                          setExtracted({ ...extracted, location: e.target.value })
                        }
                        className="h-10 w-full rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        University / School
                      </label>
                      <input
                        type="text"
                        value={extracted.university}
                        onChange={(e) =>
                          setExtracted({
                            ...extracted,
                            university: e.target.value,
                          })
                        }
                        className="h-10 w-full rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        Degree / Program
                      </label>
                      <input
                        type="text"
                        value={extracted.degree}
                        onChange={(e) =>
                          setExtracted({ ...extracted, degree: e.target.value })
                        }
                        className="h-10 w-full rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Extracted Skills */}
                <div className="space-y-2.5 rounded-[18px] bg-[var(--surface-elevated)] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                      Skills ({extracted.skills.length})
                    </p>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      Click × to remove any skill
                    </span>
                  </div>
                  {extracted.skills.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)]">
                      No skills detected in this PDF.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {extracted.skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-cream)] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-[var(--ink-primary)]"
                        >
                          <span>{skill}</span>
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            aria-label={`Remove ${skill}`}
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverse)]"
                          >
                            <Xmark className="h-2.5 w-2.5" strokeWidth={2.4} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Extracted Experiences */}
                <div className="space-y-2.5 rounded-[18px] bg-[var(--surface-elevated)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                    Experiences &amp; Projects ({extracted.experiences.length})
                  </p>
                  {extracted.experiences.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)]">
                      No experience entries detected.
                    </p>
                  ) : (
                    <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                      {extracted.experiences.map((exp, idx) => (
                        <div
                          key={`${exp.title}-${idx}`}
                          className="flex items-start justify-between gap-2 rounded-[14px] bg-[var(--surface-cream)] p-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--ink-primary)]">
                              {exp.title}
                            </p>
                            <p className="text-[11px] text-[var(--ink-muted)]">
                              {[exp.organization, exp.startDate, exp.endDate]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeExperience(idx)}
                            aria-label={`Remove ${exp.title}`}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[#fee2e2] hover:text-[#b91c1c]"
                          >
                            <Trash className="h-3.5 w-3.5" strokeWidth={1.9} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Save Destinations */}
                <div className="space-y-3 rounded-[18px] bg-[var(--surface-elevated)] p-4">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[var(--ink-primary)]">
                    <input
                      type="checkbox"
                      checked={updateProfile}
                      onChange={(e) => setUpdateProfile(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#0b0c0b]"
                    />
                    <span>
                      Auto-fill my Student Profile (basics, education, skills
                      &amp; experiences)
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[var(--ink-primary)]">
                    <input
                      type="checkbox"
                      checked={createResume}
                      onChange={(e) => setCreateResume(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#0b0c0b]"
                    />
                    <span>Create a new editable Resume in My Resumes</span>
                  </label>

                  {createResume ? (
                    <input
                      type="text"
                      value={resumeTitle}
                      onChange={(e) => setResumeTitle(e.target.value)}
                      placeholder="Resume title"
                      className="h-10 w-full rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                    />
                  ) : null}
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
                  >
                    <WarningTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={2}
                    />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setExtracted(null);
                      setError(null);
                    }}
                    className="inline-flex h-10 items-center rounded-[12px] bg-[var(--surface-elevated)] px-4 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    Choose another PDF
                  </button>
                  <ActionButton
                    type="button"
                    status={applyFeedback.status}
                    loading={isApplying}
                    onClick={handleApply}
                    idleIcon={<CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2} />}
                    loadingLabel="Saving details…"
                    successLabel="Imported!"
                    errorLabel="Failed"
                    emphasis="strong"
                    className="h-10 rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-60"
                  >
                    Apply to Profile &amp; Create Resume
                  </ActionButton>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  id="cv-pdf-upload-input"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) =>
                    handleSelectPdf(e.target.files?.[0] ?? null)
                  }
                  className="sr-only"
                />

                {file ? (
                  <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[var(--surface-elevated)] p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--surface-cream)] text-[var(--ink-primary)]">
                        <Page className="h-5 w-5" strokeWidth={1.9} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                          {file.name}
                        </p>
                        <p className="font-mono text-xs text-[var(--ink-muted)]">
                          PDF · {formatBytes(file.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isExtracting}
                      onClick={() => {
                        setFile(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                      aria-label="Remove PDF"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-muted)] hover:bg-[#fee2e2] hover:text-[#b91c1c] disabled:opacity-50"
                    >
                      <Trash className="h-4 w-4" strokeWidth={1.9} />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="cv-pdf-upload-input"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                      const dropped = e.dataTransfer.files?.[0] ?? null;
                      if (dropped) handleSelectPdf(dropped);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[20px] border border-dashed bg-[var(--surface-elevated)] px-6 py-10 text-center transition-colors ${
                      isDragOver
                        ? "border-[var(--ink-primary)] bg-[var(--surface-stone)]/50"
                        : "border-[var(--border-strong)] hover:border-[var(--ink-primary)]"
                    }`}
                  >
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)]">
                      <CloudUpload className="h-6 w-6" strokeWidth={1.9} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        Drop your PDF CV here, or click to browse
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        PDF only · up to 5 MB · Analyzed privately on the server
                      </p>
                    </div>
                  </label>
                )}

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
                  >
                    <WarningTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={2}
                    />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    data-cuelume-close=""
                    onClick={handleClose}
                    className="inline-flex h-10 items-center rounded-[12px] bg-[var(--surface-elevated)] px-4 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    Cancel
                  </button>
                  <ActionButton
                    type="button"
                    status={extractFeedback.status}
                    loading={isExtracting}
                    disabled={!file}
                    playLoadingSound
                    onClick={handleAnalyzePdf}
                    idleIcon={<Spark className="h-4 w-4 shrink-0" strokeWidth={2} />}
                    loadingLabel="Analyzing PDF with Gemini…"
                    successLabel="Extracted!"
                    errorLabel="Failed"
                    emphasis="strong"
                    className="h-10 rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-50"
                  >
                    Analyze CV
                  </ActionButton>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
