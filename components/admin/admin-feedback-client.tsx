"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChatBubble,
  CheckCircle,
  MediaImage,
  Search,
  Trash,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { deleteFeedbackAction } from "@/lib/admin/actions";
import {
  filterAdminFeedback,
  type AdminFeedbackRow,
  type FeedbackCategoryFilter,
} from "@/lib/admin/feedback";
import { getUserInitials } from "@/lib/dashboard/readiness";
import { FEEDBACK_CATEGORY_META } from "@/lib/feedback/schemas";

interface AdminFeedbackClientProps {
  initialFeedback: AdminFeedbackRow[];
}

const CATEGORY_TABS: ReadonlyArray<{
  id: FeedbackCategoryFilter;
  label: string;
}> = [
  { id: "all", label: "All" },
  { id: "bug", label: "Bugs" },
  { id: "suggestion", label: "Suggestions" },
  { id: "general", label: "General" },
];

const SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function AdminFeedbackClient({
  initialFeedback,
}: AdminFeedbackClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [items, setItems] = useState<AdminFeedbackRow[]>(initialFeedback);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState<FeedbackCategoryFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminFeedbackRow | null>(
    null
  );
  const [lightboxItem, setLightboxItem] = useState<AdminFeedbackRow | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!confirmDelete && !lightboxItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDelete(null);
        setLightboxItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDelete, lightboxItem]);

  const counts = useMemo(() => {
    let bug = 0;
    let suggestion = 0;
    let general = 0;
    for (const item of items) {
      if (item.category === "bug") bug += 1;
      else if (item.category === "suggestion") suggestion += 1;
      else general += 1;
    }
    return { all: items.length, bug, suggestion, general };
  }, [items]);

  const filtered = useMemo(
    () =>
      filterAdminFeedback(items, {
        query,
        category: categoryFilter,
      }),
    [items, query, categoryFilter]
  );

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }

  function handleConfirmDelete() {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setError(null);
    setBusyId(target.id);

    startTransition(async () => {
      const result = await deleteFeedbackAction({ feedbackId: target.id });
      setBusyId(null);
      setConfirmDelete(null);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setItems((prev) => prev.filter((item) => item.id !== target.id));
      showToast(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6 pt-1">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            User Insights
          </p>
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            User feedback
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Review bug reports, feature suggestions, screenshots, and notes
            submitted by students.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 self-start rounded-full bg-[var(--surface-cream)] px-4 py-2 text-xs font-medium text-[var(--ink-muted)] sm:self-auto">
          <span>
            <strong className="font-mono font-semibold text-[var(--ink-primary)]">
              {filtered.length}
            </strong>{" "}
            shown
          </span>
          <span className="h-3 w-px bg-[var(--border-hairline)]" />
          <span>
            <strong className="font-mono font-semibold text-[#b91c1c] dark:text-[#fca5a5]">
              {counts.bug}
            </strong>{" "}
            bugs
          </span>
        </div>
      </div>

      {/* Search + Category Filter Bar */}
      <div className="flex flex-col gap-3 rounded-[22px] bg-[var(--surface-cream)] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={2}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, message, student, email, or route..."
            className="h-10 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] pl-10 pr-4 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter feedback by category"
          className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[var(--surface-elevated)] p-1"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            const tabCount = counts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "text-[var(--ink-inverse)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="admin-feedback-filter-pill"
                    transition={
                      prefersReducedMotion ? { duration: 0 } : SPRING
                    }
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[var(--ink-primary)]"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 font-mono text-[11px] ${
                    active
                      ? "text-[var(--ink-inverse)]/80"
                      : "text-[var(--ink-muted)]"
                  }`}
                >
                  {tabCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Toast / Error */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING}
            className="flex items-center gap-2 rounded-[16px] bg-[#dff3e7] px-4 py-3 text-xs font-semibold text-[#17643a] dark:bg-[#163322] dark:text-[#86efac]"
          >
            <CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>{toast}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[16px] bg-[#fee2e2] px-4 py-3 text-xs font-semibold text-[#b91c1c] dark:bg-[#3b1c1c] dark:text-[#fca5a5]"
        >
          <WarningTriangle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Feedback List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] bg-[var(--surface-cream)] px-6 py-16 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-muted)]">
            <ChatBubble className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <p className="mt-4 text-sm font-semibold text-[var(--ink-primary)]">
            {items.length === 0
              ? "No user feedback yet"
              : "No matching feedback entries"}
          </p>
          <p className="mt-1 max-w-sm text-xs text-[var(--ink-muted)]">
            {items.length === 0
              ? "Submissions from the student Send feedback page will appear here automatically."
              : "Try clearing your search query or switching to a different category filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const meta =
              FEEDBACK_CATEGORY_META[item.category] ??
              FEEDBACK_CATEGORY_META.general;
            const initials = getUserInitials(item.userFullName, item.userEmail);
            const isBusy = busyId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-[22px] bg-[var(--surface-cream)] p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    {/* Badges & Metadata Row */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                          aria-hidden="true"
                        />
                        {meta.label}
                      </span>

                      {item.pagePath ? (
                        <span className="rounded-full bg-[var(--surface-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                          {item.pagePath}
                        </span>
                      ) : null}

                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>

                    {/* Title & Message */}
                    <div>
                      <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                        {item.title}
                      </h2>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {item.message}
                      </p>
                    </div>

                    {/* Screenshot Attachment Preview */}
                    {item.attachmentSignedUrl ? (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setLightboxItem(item)}
                          className="group inline-flex items-center gap-3 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-2 pr-3.5 text-left transition-colors hover:border-[var(--ink-primary)]/30"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.attachmentSignedUrl}
                            alt={`Screenshot for ${item.title}`}
                            className="h-12 w-16 rounded-[10px] object-cover"
                          />
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)] group-hover:underline">
                              <MediaImage
                                className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                                strokeWidth={2}
                              />
                              <span>View attached screenshot</span>
                            </span>
                            <p className="text-[11px] text-[var(--ink-muted)]">
                              Click to inspect full size
                            </p>
                          </div>
                        </button>
                      </div>
                    ) : null}

                    {/* Submitter Footer */}
                    <div className="flex items-center gap-2.5 pt-2">
                      <UserAvatar
                        src={item.userAvatarUrl}
                        alt={item.userFullName}
                        initials={initials}
                        className="h-7 w-7"
                        textClassName="text-[10px] font-semibold"
                      />
                      <div className="min-w-0 text-xs">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {item.userFullName}
                        </span>
                        <span className="mx-1.5 text-[var(--ink-muted)]">·</span>
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {item.userEmail}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDelete(item)}
                      aria-label={`Delete feedback ${item.title}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:border-[#fecdd3] hover:bg-[#fff1f2] hover:text-[#be123c] disabled:opacity-50 dark:hover:border-[#5f1d2a] dark:hover:bg-[#3b1c1c] dark:hover:text-[#fca5a5]"
                    >
                      <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{isBusy ? "Deleting..." : "Delete"}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Screenshot Lightbox Modal */}
      <AnimatePresence>
        {lightboxItem && lightboxItem.attachmentSignedUrl ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Screenshot preview for ${lightboxItem.title}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxItem(null)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              transition={SPRING}
              className="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
                <div className="min-w-0 pr-4">
                  <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                    {lightboxItem.title}
                  </p>
                  <p className="truncate text-xs text-[var(--ink-muted)]">
                    Submitted by {lightboxItem.userFullName} ({lightboxItem.userEmail})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Close preview"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
              <div className="flex max-h-[calc(90vh-4.5rem)] items-center justify-center overflow-auto bg-[var(--surface-cream)] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lightboxItem.attachmentSignedUrl}
                  alt={`Screenshot for ${lightboxItem.title}`}
                  className="max-h-[75vh] w-auto rounded-[14px] object-contain"
                />
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDelete ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm feedback deletion"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDelete(null)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              transition={SPRING}
              className="relative z-10 w-full max-w-md rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                    Delete feedback entry?
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    This permanently removes &ldquo;{confirmDelete.title}&rdquo;
                    {confirmDelete.attachmentPath
                      ? " and its attached screenshot"
                      : ""}
                    .
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  aria-label="Close modal"
                  className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="h-9 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="h-9 rounded-[12px] bg-[#dc2626] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Delete permanently
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
