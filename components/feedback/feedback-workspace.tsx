"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bug,
  ChatBubble,
  CheckCircle,
  CloudUpload,
  LightBulbOn,
  MediaImage,
  SendDiagonal,
  Trash,
  WarningTriangle,
} from "iconoir-react";
import { submitFeedbackAction } from "@/lib/feedback/actions";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import {
  ALLOWED_FEEDBACK_IMAGE_TYPES,
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_META,
  MAX_FEEDBACK_IMAGE_BYTES,
  type FeedbackCategory,
  type FeedbackSubmissionRecord,
} from "@/lib/feedback/schemas";

interface FeedbackWorkspaceProps {
  initialSubmissions: FeedbackSubmissionRecord[];
  userEmail: string;
}

const CATEGORY_ICONS: Record<FeedbackCategory, typeof Bug> = {
  bug: Bug,
  suggestion: LightBulbOn,
  general: ChatBubble,
};

const AREA_OPTIONS = [
  "Home dashboard",
  "Find jobs",
  "Applications Kanban",
  "AI resume & builder",
  "Profile & Career Pass",
  "Settings",
  "Other",
] as const;

const SPRING_SNAPPY = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FeedbackWorkspace({
  initialSubmissions,
  userEmail,
}: FeedbackWorkspaceProps) {
  const prefersReducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submissions, setSubmissions] =
    useState<FeedbackSubmissionRecord[]>(initialSubmissions);
  const [category, setCategory] = useState<FeedbackCategory>("suggestion");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [pagePath, setPagePath] = useState<string>(AREA_OPTIONS[0]);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isSubmitting, startSubmitting] = useTransition();
  const submitFeedback = useActionFeedback();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleSelectFile(nextFile: File | null) {
    setError(null);
    if (!nextFile) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (
      !(ALLOWED_FEEDBACK_IMAGE_TYPES as readonly string[]).includes(
        nextFile.type
      )
    ) {
      setError("Please upload a PNG, JPG, WebP, or GIF image.");
      return;
    }

    if (nextFile.size > MAX_FEEDBACK_IMAGE_BYTES) {
      setError("Screenshot must be 5 MB or smaller.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("category", category);
    formData.set("title", title);
    formData.set("message", message);
    formData.set("pagePath", pagePath);
    if (file) {
      formData.set("attachment", file);
    }

    submitFeedback.setLoading();
    startSubmitting(async () => {
      const result = await submitFeedbackAction(formData);
      if (!result.ok) {
        setError(result.error);
        submitFeedback.setError();
        return;
      }

      setSubmissions((prev) => [result.submission, ...prev]);
      setTitle("");
      setMessage("");
      handleSelectFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      submitFeedback.setSuccess();
      setToast("Feedback sent! Thank you for helping shape workslop.");
    });
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={SPRING_SNAPPY}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)] shadow-lg"
          >
            <CheckCircle className="h-4 w-4 text-[#4cd07d]" strokeWidth={2.2} />
            <span>{toast}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Editorial Header matching Home & Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            Send feedback
          </h1>
          <p className="max-w-xl text-sm text-[var(--ink-muted)]">
            Spotted a bug, have a feature idea, or want to share a thought? Drop
            a note and optional screenshot straight to the workslop team.
          </p>
        </div>

        <Link
          href="/app/roadmap"
          className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] sm:self-auto"
        >
          <span>View product roadmap →</span>
        </Link>
      </div>

      {/* Main 2-Column Figma Bento Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Warm Cream Feedback Composer */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-[22px] bg-[var(--surface-cream)] p-6 sm:p-7 lg:col-span-7"
        >
          {/* 3 Feedback Types */}
          <div className="space-y-2.5">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
              1. Feedback type
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {FEEDBACK_CATEGORIES.map((item) => {
                const meta = FEEDBACK_CATEGORY_META[item];
                const Icon = CATEGORY_ICONS[item];
                const active = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    data-cuelume-select=""
                    onClick={() => setCategory(item)}
                    aria-pressed={active}
                    className={`flex flex-col items-start gap-2 rounded-[18px] bg-[var(--surface-elevated)] p-4 text-left transition-all ${
                      active
                        ? "ring-2 ring-[var(--ink-primary)]"
                        : "hover:ring-1 hover:ring-[var(--border-strong)]"
                    }`}
                  >
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-[12px] ${meta.badgeClass}`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        {meta.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                        {meta.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary & Area */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="feedback-title"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Short summary
              </label>
              <input
                id="feedback-title"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === "bug"
                    ? "e.g. Kanban card won't drop on Safari mobile"
                    : category === "suggestion"
                      ? "e.g. Add salary filter to Find jobs"
                      : "e.g. Loving the 3D Career Pass!"
                }
                className="h-11 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="feedback-area"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Area
              </label>
              <select
                id="feedback-area"
                value={pagePath}
                onChange={(e) => setPagePath(e.target.value)}
                className="h-11 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
              >
                {AREA_OPTIONS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Detailed Message */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="feedback-message"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Details
              </label>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {message.length} / 3000
              </span>
            </div>
            <textarea
              id="feedback-message"
              rows={5}
              required
              maxLength={3000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what happened or what you'd love to see next..."
              className="w-full resize-y rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          {/* Image / Screenshot Upload */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
              Screenshot or image (optional · max 5 MB)
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
              className="sr-only"
              id="feedback-screenshot"
            />

            {previewUrl && file ? (
              <div className="flex items-center justify-between gap-4 rounded-[18px] bg-[var(--surface-elevated)] p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Uploaded screenshot preview"
                    className="h-16 w-20 shrink-0 rounded-[12px] border border-[var(--border-hairline)] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {file.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  aria-label="Remove uploaded image"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-muted)] transition-colors hover:bg-[#fee2e2] hover:text-[#b91c1c]"
                >
                  <Trash className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </div>
            ) : (
              <label
                htmlFor="feedback-screenshot"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  if (dropped) handleSelectFile(dropped);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed bg-[var(--surface-elevated)] px-5 py-7 text-center transition-colors ${
                  isDragOver
                    ? "border-[var(--ink-primary)] bg-[var(--surface-stone)]/50"
                    : "border-[var(--border-strong)] hover:border-[var(--ink-primary)]"
                }`}
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)]">
                  <CloudUpload className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    Click to upload or drag &amp; drop a screenshot
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                    PNG, JPG, WebP, or GIF up to 5 MB
                  </p>
                </div>
              </label>
            )}
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
            >
              <WarningTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-[var(--ink-muted)]">
              Submitting as{" "}
              <span className="font-semibold text-[var(--ink-secondary)]">
                {userEmail}
              </span>
            </p>
            <ActionButton
              type="submit"
              status={submitFeedback.status}
              loading={isSubmitting}
              idleIcon={<SendDiagonal className="h-4 w-4 shrink-0" strokeWidth={2} />}
              loadingLabel="Sending…"
              successLabel="Sent!"
              errorLabel="Failed"
              emphasis="strong"
              className="h-11 rounded-[12px] bg-[var(--ink-primary)] px-6 text-sm font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-60"
            >
              Submit feedback
            </ActionButton>
          </div>
        </form>

        {/* Right: Recent Submissions History */}
        <aside className="space-y-4 rounded-[22px] bg-[var(--surface-cream)] p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Your recent notes
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Saved privately to your account
              </p>
            </div>
            <span className="rounded-full bg-[var(--surface-elevated)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--ink-secondary)]">
              {submissions.length}
            </span>
          </div>

          {submissions.length === 0 ? (
            <div className="rounded-[18px] bg-[var(--surface-elevated)] px-5 py-10 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No feedback sent yet
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Your bug reports and feature suggestions will appear here once
                submitted.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {submissions.map((item) => {
                const meta = FEEDBACK_CATEGORY_META[item.category];
                return (
                  <article
                    key={item.id}
                    className="rounded-[18px] bg-[var(--surface-elevated)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        <span>{meta.shortLabel}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {formatRelativeDate(item.created_at)}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {item.message}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                      {item.page_path ? (
                        <span className="rounded-full bg-[var(--surface-cream)] px-2 py-0.5 font-medium">
                          {item.page_path}
                        </span>
                      ) : null}
                      {item.attachment_path ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#34a45d]">
                          <MediaImage className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Screenshot attached</span>
                        </span>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
