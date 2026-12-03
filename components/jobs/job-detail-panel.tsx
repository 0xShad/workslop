"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  CheckCircle,
  Clock,
  KanbanBoard,
  MapPin,
  OpenNewWindow,
  Spark,
  Suitcase,
  Xmark,
} from "iconoir-react";
import { isSafeJobUrl } from "@/lib/applications/schemas";
import {
  formatEmploymentTypeLabel,
  formatPostedRelative,
  formatSalaryRange,
  formatWorkModeLabel,
  type MatchedJobListing,
} from "@/lib/jobs/schemas";
import {
  getMatchTone,
  MatchScoreBadge,
} from "@/components/jobs/match-score-badge";
import { ActionButton } from "@/components/ui/action-button";

interface JobDetailPanelProps {
  item: MatchedJobListing;
  isSaved: boolean;
  trackedApplicationId: string | null;
  savingBookmark: boolean;
  savingTracker: boolean;
  renderedAt: number;
  onToggleSave: (jobId: string) => void;
  onSaveToTracker: (jobId: string) => void;
  onClose?: () => void;
}

const PROGRESS_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.5,
};

export function JobDetailPanel({
  item,
  isSaved,
  trackedApplicationId,
  savingBookmark,
  savingTracker,
  renderedAt,
  onToggleSave,
  onSaveToTracker,
  onClose,
}: JobDetailPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const { job, match } = item;
  const tone = getMatchTone(match.score);
  const salaryText = formatSalaryRange(
    job.salary_min,
    job.salary_max,
    job.currency
  );
  const postedText = formatPostedRelative(job.posted_at, renderedAt);
  const hasSafeApplyUrl =
    job.apply_url.trim().length > 0 && isSafeJobUrl(job.apply_url);

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <MatchScoreBadge score={match.score} showLabel size="md" />
            <span className="inline-flex items-center rounded-full bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
              {formatWorkModeLabel(job.work_mode)}
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
              {formatEmploymentTypeLabel(job.employment_type)}
            </span>
          </div>

          <h2 className="mt-3 text-xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-2xl">
            {job.title}
          </h2>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)]">
              <Suitcase className="h-3.5 w-3.5 text-[var(--ink-muted)]" strokeWidth={2} />
              <span>{job.company}</span>
            </span>
            {job.location ? (
              <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                <MapPin className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{job.location}</span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
              <Clock className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{postedText}</span>
            </span>
          </div>

          {salaryText ? (
            <p className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
              {salaryText}
            </p>
          ) : null}
        </div>

        {onClose ? (
          <button
            type="button"
            data-cuelume-close=""
            onClick={onClose}
            aria-label="Close job details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <Xmark className="h-4 w-4" strokeWidth={2.2} />
          </button>
        ) : null}
      </div>

      {/* Primary Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {trackedApplicationId ? (
          <Link
            href={`/app/applications?selected=${encodeURIComponent(trackedApplicationId)}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-positive)]/30 bg-[var(--tone-green-pale)] px-4 py-2 text-xs font-semibold text-[var(--status-positive)] transition-colors hover:opacity-90"
          >
            <CheckCircle className="h-4 w-4" strokeWidth={2.2} />
            <span>In Tracker</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </Link>
        ) : (
          <ActionButton
            type="button"
            loading={savingTracker}
            onClick={() => onSaveToTracker(job.id)}
            idleIcon={<KanbanBoard className="h-4 w-4 shrink-0" strokeWidth={2.1} />}
            loadingLabel="Saving..."
            successLabel="In Tracker"
            className="rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
          >
            Save to Tracker
          </ActionButton>
        )}

        <motion.button
          type="button"
          data-cuelume-toggle=""
          disabled={savingBookmark}
          onClick={() => onToggleSave(job.id)}
          aria-pressed={isSaved}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
            isSaved
              ? "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
              : "bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:bg-[var(--surface-stone)]"
          }`}
        >
          <motion.span
            key={isSaved ? "saved" : "unsaved"}
            initial={prefersReducedMotion ? false : { scale: 0.7 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0, duration: 0.24 }}
            className="inline-flex items-center justify-center"
          >
            <Bookmark
              className="h-4 w-4"
              strokeWidth={2}
              fill={isSaved ? "currentColor" : "none"}
            />
          </motion.span>
          <span>{isSaved ? "Saved" : "Save"}</span>
        </motion.button>

        <Link
          href={`/app/studio?job=${encodeURIComponent(job.id)}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#3b34a4] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Spark className="h-4 w-4" strokeWidth={2.1} />
          <span>Tailor in AI Studio</span>
        </Link>

        {hasSafeApplyUrl ? (
          <a
            href={job.apply_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
          >
            <span>Apply directly</span>
            <OpenNewWindow className="h-3.5 w-3.5" strokeWidth={2.1} />
          </a>
        ) : null}
      </div>

      {/* Transparent Match Breakdown */}
      <section
        aria-label="Transparent match breakdown"
        className="rounded-[18px] bg-[var(--surface-elevated)] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              Transparent Match Breakdown
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Grounded strictly in your real profile skills, experiences, and
              target roles.
            </p>
          </div>
          <span className="text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
            {match.score}%
          </span>
        </div>

        {/* Score Bar */}
        <div
          role="progressbar"
          aria-valuenow={match.score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Job match score"
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]"
        >
          <motion.div
            key={job.id}
            initial={{ width: prefersReducedMotion ? `${match.score}%` : "0%" }}
            animate={{ width: `${match.score}%` }}
            transition={prefersReducedMotion ? { duration: 0.14 } : PROGRESS_SPRING}
            className={`h-full rounded-full ${tone.barClass}`}
          />
        </div>

        {/* Explainable Reasons */}
        {match.reasons.length > 0 ? (
          <ul className="mt-3.5 space-y-1.5">
            {match.reasons.map((reason) => (
              <li
                key={reason}
                className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ink-secondary)]"
              >
                <span
                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone.dotClass}`}
                  aria-hidden="true"
                />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {/* Skills Breakdown */}
        <div className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-3.5">
          {match.matchedSkills.length > 0 ? (
            <div>
              <p className="text-[11px] font-semibold text-[var(--status-positive)]">
                Matched Required Skills ({match.matchedSkills.length})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {match.matchedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-positive)]"
                  >
                    <CheckCircle className="h-3 w-3" strokeWidth={2.2} />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {match.matchedNiceToHave.length > 0 ? (
            <div>
              <p className="text-[11px] font-semibold text-[var(--accent-ink)]">
                Matched Nice-to-Have ({match.matchedNiceToHave.length})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {match.matchedNiceToHave.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-ink)]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {match.missingSkills.length > 0 ? (
            <div>
              <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                Skills to Grow ({match.missingSkills.length})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {match.missingSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Role Description */}
      <section aria-label="Role overview" className="space-y-2">
        <h3 className="text-sm font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
          About this role
        </h3>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink-secondary)]">
          {job.description || "No detailed description provided by the employer."}
        </p>

        {job.nice_to_have_skills.length > 0 ? (
          <div className="pt-2">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">
              Nice-to-have skills
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {job.nice_to_have_skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Source & Direct Apply Transparency Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--ink-muted)]">
        <span>Source: {job.source_name ?? "workslop Curated PH"}</span>
        <span>External link opens employer site directly — no auto-apply.</span>
      </div>
    </div>
  );
}
