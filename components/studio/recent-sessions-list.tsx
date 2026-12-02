"use client";

import { Clock, Spark } from "iconoir-react";
import type { AiTailoringSessionRecord } from "@/lib/ai/schemas";

interface RecentSessionsListProps {
  sessions: readonly AiTailoringSessionRecord[];
  activeSessionId: string | null;
  resumeTitleById: ReadonlyMap<string, string>;
  onSelectSession: (session: AiTailoringSessionRecord) => void;
}

function formatSessionDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function RecentSessionsList({
  sessions,
  activeSessionId,
  resumeTitleById,
  onSelectSession,
}: RecentSessionsListProps) {
  if (sessions.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recent Tailoring Sessions"
      className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock
            className="h-4 w-4 text-[var(--ink-muted)]"
            strokeWidth={1.9}
          />
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            Recent Tailoring Sessions
          </h2>
        </div>
        <span className="text-xs text-[var(--ink-muted)]">
          Click any session to revisit its suggestions
        </span>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {sessions.map((session) => {
          const isActive = session.id === activeSessionId;
          const resumeName =
            resumeTitleById.get(session.resume_id) ?? "Saved Resume";
          const suggestionsCount = session.analysis.suggestions.length;
          const gapsCount = session.analysis.missingKeywords.length;

          return (
            <button
              key={session.id}
              type="button"
              onClick={() => onSelectSession(session)}
              className={`group flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                isActive
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/45"
                  : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                  <Spark className="h-3 w-3" strokeWidth={2} />
                  {suggestionsCount}{" "}
                  {suggestionsCount === 1 ? "edit" : "edits"}
                </span>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {formatSessionDate(session.created_at)}
                </span>
              </div>

              <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-[var(--ink-primary)]">
                {session.job_title || "Pasted Job Description"}
              </p>

              <p className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-muted)]">
                Resume: {resumeName}
              </p>

              {gapsCount > 0 ? (
                <p className="mt-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                  {gapsCount} skill {gapsCount === 1 ? "gap" : "gaps"} flagged
                </p>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
