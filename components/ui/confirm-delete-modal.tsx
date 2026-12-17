"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Trash, WarningTriangle, Xmark } from "iconoir-react";

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  warning?: React.ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  isBusy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  warning,
  confirmLabel = "Delete permanently",
  busyLabel = "Deleting…",
  isBusy = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isBusy) {
        onCancel();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isBusy, onCancel]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isBusy) onCancel();
            }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={{ type: "spring", bounce: 0, duration: 0.28 }}
            className="relative z-10 w-full max-w-md rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#fff1f2] text-[#be123c]">
                  <WarningTriangle className="h-5 w-5" strokeWidth={2} />
                </span>
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={onCancel}
                aria-label="Close confirmation dialog"
                className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-cream)] disabled:opacity-50"
              >
                <Xmark className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              {description}
            </div>

            {warning ? (
              <div className="mt-3 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-xs font-medium text-[#92400e]">
                {warning}
              </div>
            ) : null}

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={onCancel}
                className="inline-flex h-10 items-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={onConfirm}
                className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-[#be123c] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9f1239] disabled:opacity-60"
              >
                <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{isBusy ? busyLabel : confirmLabel}</span>
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
