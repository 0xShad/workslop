"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  CheckCircle,
  Copy,
  InfoCircle,
  ShieldCheck,
  Spark,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import { ActionButton } from "@/components/ui/action-button";
import type {
  AiAnalysisResponse,
  ApplySuggestionsMode,
} from "@/lib/ai/schemas";

interface ReviewDiffPanelProps {
  analysis: AiAnalysisResponse;
  resumeTitle: string;
  jobTitle: string;
  approvedIds: ReadonlySet<string>;
  onToggleApprove: (id: string) => void;
  onApproveAll: () => void;
  onKeepAllOriginal: () => void;
  onApply: (mode: ApplySuggestionsMode) => void;
  isApplying: boolean;
  applyingMode: ApplySuggestionsMode | null;
  applyError: string | null;
  appliedResult: {
    resumeId: string;
    resumeTitle: string;
    appliedCount: number;
    mode: ApplySuggestionsMode;
  } | null;
}

const CARD_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.36,
};

const PILL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.28,
};

export function ReviewDiffPanel({
  analysis,
  resumeTitle,
  jobTitle,
  approvedIds,
  onToggleApprove,
  onApproveAll,
  onKeepAllOriginal,
  onApply,
  isApplying,
  applyingMode,
  applyError,
  appliedResult,
}: ReviewDiffPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const totalSuggestions = analysis.suggestions.length;
  const approvedCount = analysis.suggestions.filter((item) =>
    approvedIds.has(item.id)
  ).length;

  return (
    <motion.section
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={CARD_SPRING}
      className="space-y-5"
      aria-label="AI Resume Review Diff"
    >
      {/* Grounding & Human-in-the-Loop Guarantee Banner */}
      <div className="flex flex-col gap-3 rounded-[22px] border border-[var(--accent-border)] bg-[var(--accent-soft)]/55 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--ink-inverse)]">
            <ShieldCheck className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Grounded in your real profile. Review and approve every edit before
              applying.
            </p>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Tailoring <span className="font-semibold">{resumeTitle}</span>
              {jobTitle ? (
                <>
                  {" "}
                  for <span className="font-semibold">{jobTitle}</span>
                </>
              ) : null}
              . Nothing changes on your resume until you explicitly approve and
              commit below.
            </p>
          </div>
        </div>
        {totalSuggestions > 0 ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onApproveAll}
              disabled={isApplying || approvedCount === totalSuggestions}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-50"
            >
              Approve all
            </button>
            <button
              type="button"
              onClick={onKeepAllOriginal}
              disabled={isApplying || approvedCount === 0}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)] disabled:opacity-50"
            >
              Keep all original
            </button>
          </div>
        ) : null}
      </div>

      {/* Overall Coaching Note */}
      <div
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
          <Spark className="h-4 w-4" strokeWidth={1.9} />
          <span>Gemini Assessment</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)] sm:text-[15px]">
          {analysis.overallNote}
        </p>
      </div>

      {/* Honest Skill Gaps Card */}
      <div
        className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Skill Gaps
              </h3>
              <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                Not in your profile — not added to your resume
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              These keywords appear in the job description but aren&apos;t listed
              on your verified profile. We never fabricate them into your resume.
            </p>
          </div>
          <Link
            href="/app/profile"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] transition hover:text-[var(--accent-primary-hover)]"
          >
            <span>Have one? Add to profile</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>
        </div>

        {analysis.missingKeywords.length > 0 ? (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {analysis.missingKeywords.map((keyword) => (
              <span
                key={keyword}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ink-tertiary)]" />
                {keyword}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[var(--status-positive)]">
            <CheckCircle className="h-4 w-4" strokeWidth={1.9} />
            <span>
              No major skill gaps detected — your verified profile already covers
              the core skills mentioned in this posting.
            </span>
          </p>
        )}
      </div>

      {/* Side-by-Side Diff Suggestion Cards */}
      {totalSuggestions === 0 ? (
        <div
          className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 text-center"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            No wording changes needed right now
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Your current summary and experience bullets already reflect your real
            background cleanly for this role. You can add more project bullets in
            the Resume Builder if you&apos;d like deeper tailoring.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {analysis.suggestions.map((suggestion, index) => {
            const isApproved = approvedIds.has(suggestion.id);
            const sectionTag =
              suggestion.targetSection === "summary"
                ? "Summary"
                : "Experience Bullet";

            return (
              <motion.article
                key={suggestion.id}
                layout={!prefersReducedMotion}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...CARD_SPRING,
                  delay: prefersReducedMotion ? 0 : Math.min(index * 0.04, 0.2),
                }}
                className={`rounded-[22px] border p-5 transition-colors ${
                  isApproved
                    ? "border-[var(--accent-border)] bg-[var(--surface-elevated)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-elevated)]"
                }`}
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                {/* Card Header & Approve / Keep Original Controls */}
                <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)]">
                        {sectionTag}
                      </span>
                      <h4 className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {suggestion.sectionLabel}
                      </h4>
                    </div>
                  </div>

                  {/* Segmented Approve / Keep Original Pill Toggle */}
                  <div
                    role="group"
                    aria-label={`Decision for ${suggestion.sectionLabel}`}
                    className="inline-flex shrink-0 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!isApproved) onToggleApprove(suggestion.id);
                      }}
                      disabled={isApplying}
                      aria-pressed={isApproved}
                      className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        isApproved
                          ? "text-white"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {isApproved ? (
                        <motion.span
                          layoutId={`decision-pill-${suggestion.id}`}
                          transition={PILL_SPRING}
                          className="absolute inset-0 rounded-full bg-[var(--accent-primary)]"
                        />
                      ) : null}
                      <Check
                        className="relative z-10 h-3.5 w-3.5"
                        strokeWidth={2.2}
                      />
                      <span className="relative z-10">Approve</span>
                    </button>

                    <button
                      type="button"
                      data-cuelume-select=""
                      onClick={() => {
                        if (isApproved) onToggleApprove(suggestion.id);
                      }}
                      disabled={isApplying}
                      aria-pressed={!isApproved}
                      className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        !isApproved
                          ? "text-[var(--ink-primary)]"
                          : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {!isApproved ? (
                        <motion.span
                          layoutId={`decision-pill-${suggestion.id}`}
                          transition={PILL_SPRING}
                          className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-xs"
                        />
                      ) : null}
                      <Xmark
                        className="relative z-10 h-3.5 w-3.5"
                        strokeWidth={2.1}
                      />
                      <span className="relative z-10">Keep Original</span>
                    </button>
                  </div>
                </div>

                {/* Side-by-Side Original vs Suggested */}
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                      Original
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {suggestion.originalText ? (
                        suggestion.originalText
                      ) : (
                        <span className="italic text-[var(--ink-muted)]">
                          (Currently empty)
                        </span>
                      )}
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      isApproved
                        ? "border-[var(--accent-border)] bg-[var(--accent-soft)]/35"
                        : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                        Suggested
                      </p>
                      {isApproved ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--status-positive)]">
                          <CheckCircle className="h-3.5 w-3.5" strokeWidth={2} />
                          Approved
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-primary)]">
                      {suggestion.suggestedText}
                    </p>
                  </div>
                </div>

                {/* Rationale & Grounded Fact */}
                <div className="mt-3.5 grid grid-cols-1 gap-2 rounded-xl bg-[var(--surface-subtle)]/55 px-3.5 py-2.5 text-xs sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <InfoCircle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                      strokeWidth={1.9}
                    />
                    <p className="text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        Why:{" "}
                      </span>
                      {suggestion.rationale}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-positive)]"
                      strokeWidth={1.9}
                    />
                    <p className="text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        Grounded in:{" "}
                      </span>
                      {suggestion.groundedInFact}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Confirmation Banner after Apply */}
      {appliedResult ? (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={CARD_SPRING}
          role="status"
          className="flex flex-col gap-3 rounded-[22px] border border-[var(--status-positive)]/35 bg-[var(--status-positive-soft)]/55 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <CheckCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-positive)]"
              strokeWidth={2}
            />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                {appliedResult.mode === "save_as_copy"
                  ? `Saved tailored copy "${appliedResult.resumeTitle}" with ${appliedResult.appliedCount} approved ${
                      appliedResult.appliedCount === 1 ? "change" : "changes"
                    }.`
                  : `Applied ${appliedResult.appliedCount} approved ${
                      appliedResult.appliedCount === 1 ? "change" : "changes"
                    } to "${appliedResult.resumeTitle}".`}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Review the formatted layout and export a crisp ATS PDF in the
                Resume Builder.
              </p>
            </div>
          </div>
          <Link
            href={`/app/resumes/${appliedResult.resumeId}`}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--ink-inverse)] transition hover:bg-[var(--accent-primary-hover)]"
          >
            <span>Open &amp; Export PDF</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </Link>
        </motion.div>
      ) : null}

      {/* Apply Error Notice */}
      {applyError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)]/75 px-4 py-3 text-xs font-medium text-[var(--status-danger)]"
        >
          <WarningTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{applyError}</span>
        </div>
      ) : null}

      {/* Sticky Bottom Translucent Commit Bar */}
      {totalSuggestions > 0 ? (
        <div
          className="glass-surface sticky bottom-4 z-20 flex flex-col gap-3 rounded-[22px] border border-[var(--border-hairline)] p-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ boxShadow: "var(--shadow-island-scrolled)" }}
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              {approvedCount} of {totalSuggestions}{" "}
              {totalSuggestions === 1 ? "suggestion" : "suggestions"} approved
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              {approvedCount === 0
                ? "Approve at least one suggestion above to apply changes."
                : "Only approved edits will be written. Missing skills are never added."}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ActionButton
              type="button"
              onClick={() => onApply("save_as_copy")}
              loading={isApplying && applyingMode === "save_as_copy"}
              status={
                appliedResult?.mode === "save_as_copy" ? "success" : "idle"
              }
              disabled={isApplying || approvedCount === 0}
              idleIcon={<Copy className="h-4 w-4 shrink-0" strokeWidth={1.9} />}
              loadingLabel="Saving copy…"
              successLabel="Copy saved!"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-50"
            >
              Save as Tailored Copy
            </ActionButton>

            <ActionButton
              type="button"
              onClick={() => onApply("update_existing")}
              loading={isApplying && applyingMode === "update_existing"}
              status={
                appliedResult?.mode === "update_existing" ? "success" : "idle"
              }
              disabled={isApplying || approvedCount === 0}
              idleIcon={<CheckCircle className="h-4 w-4 shrink-0" strokeWidth={1.9} />}
              loadingLabel="Applying changes…"
              successLabel="Applied!"
              emphasis="strong"
              className="rounded-full bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
            >
              {`Apply ${approvedCount} Approved ${
                approvedCount === 1 ? "Change" : "Changes"
              } to Resume`}
            </ActionButton>
          </div>
        </div>
      ) : null}
    </motion.section>
  );
}
