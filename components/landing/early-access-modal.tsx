"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle, Mail, Xmark } from "iconoir-react";
import {
  CAREER_STAGES,
  type CareerStage,
  type EarlyAccessEntry,
  getSavedEarlyAccess,
  saveLocalEarlyAccess,
} from "@/lib/early-access";
import { submitEarlyAccessAction } from "@/lib/early-access-action";

interface EarlyAccessModalProps {
  open: boolean;
  onClose: () => void;
}

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

export function EarlyAccessModal({ open, onClose }: EarlyAccessModalProps) {
  return (
    <AnimatePresence>
      {open ? <EarlyAccessDialogContent onClose={onClose} /> : null}
    </AnimatePresence>
  );
}

function EarlyAccessDialogContent({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState<CareerStage | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedEntry, setSavedEntry] = useState<EarlyAccessEntry | null>(() =>
    getSavedEarlyAccess()
  );
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await submitEarlyAccessAction({ email, stage });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.fieldError);
      return;
    }

    saveLocalEarlyAccess(result.entry);
    setAlreadyRegistered(Boolean(result.alreadyRegistered));
    setSavedEntry(result.entry);
    setEmail("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="early-access-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-sm"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={MODAL_SPRING}
        className="relative z-10 w-full max-w-md rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-7"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close early access dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
        >
          <Xmark className="h-4 w-4" strokeWidth={2} />
        </button>

        {savedEntry ? (
          <div className="space-y-4 py-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--tone-green-pale)] text-[var(--status-positive)]">
              <CheckCircle className="h-5 w-5" strokeWidth={2} />
            </div>

            <div className="space-y-1.5">
              <h2
                id="early-access-title"
                className="text-xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
              >
                {alreadyRegistered
                  ? "You're already on the list"
                  : "You're on the early access list"}
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                We&apos;ve noted{" "}
                <span className="font-semibold text-[var(--ink-primary)]">
                  {savedEntry.email}
                </span>
                . We&apos;ll reach out as soon as invites open.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSavedEntry(null)}
                className="text-xs font-medium text-[var(--ink-muted)] underline-offset-4 hover:text-[var(--ink-primary)] hover:underline"
              >
                Use a different email
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--ink-primary)] px-4 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="space-y-1.5 pr-6">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                Early Access
              </p>
              <h2
                id="early-access-title"
                className="text-xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
              >
                Get early access to workslop
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                Built for students, interns, and fresh graduates. No spam—just
                an invite when your spot opens.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="early-access-email"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                  strokeWidth={1.8}
                />
                <input
                  ref={inputRef}
                  id="early-access-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? "true" : "false"}
                  aria-describedby={error ? "early-access-error" : undefined}
                  className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] pl-10 pr-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </div>
              {error ? (
                <p
                  id="early-access-error"
                  role="alert"
                  className="text-xs font-medium text-[#b02e2e]"
                >
                  {error}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
                I&apos;m currently a…{" "}
                <span className="font-normal text-[var(--ink-muted)]">
                  (optional)
                </span>
              </span>
              <div className="flex flex-wrap gap-2">
                {CAREER_STAGES.map((item) => {
                  const active = stage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setStage((prev) =>
                          prev === item.id ? undefined : item.id
                        )
                      }
                      aria-pressed={active}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                          : "bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[var(--ink-primary)] px-4 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Saving…" : "Join Early Access"}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
