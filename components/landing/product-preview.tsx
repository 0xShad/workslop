"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  KanbanBoard,
  MapPin,
  Refresh,
  Search,
  Spark,
  Xmark,
} from "iconoir-react";
import {
  APPLICATION_STATUSES,
  INITIAL_APPLICATIONS,
  SAMPLE_JOB_MATCHES,
  SAMPLE_RESUME_SUGGESTIONS,
  type ApplicationStatus,
  type TrackedApplicationItem,
} from "./preview-data";

type PreviewTabId = "match" | "studio" | "tracker";

const TABS: {
  id: PreviewTabId;
  label: string;
  icon: typeof Search;
}[] = [
  { id: "match", label: "Job Match", icon: Search },
  { id: "studio", label: "AI Resume Studio", icon: Spark },
  { id: "tracker", label: "Tracker", icon: KanbanBoard },
];

const PANEL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

type DecisionState = "pending" | "approved" | "dismissed";

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("match");
  const [selectedJobId, setSelectedJobId] = useState(SAMPLE_JOB_MATCHES[0].id);
  const [decisions, setDecisions] = useState<Record<string, DecisionState>>({
    "capstone-bullet": "pending",
    "org-bullet": "pending",
  });
  const [applications, setApplications] =
    useState<TrackedApplicationItem[]>(INITIAL_APPLICATIONS);

  const selectedJob =
    SAMPLE_JOB_MATCHES.find((job) => job.id === selectedJobId) ??
    SAMPLE_JOB_MATCHES[0];

  const hasAnyDecision = Object.values(decisions).some(
    (state) => state !== "pending"
  );

  function updateApplicationStatus(id: string, status: ApplicationStatus) {
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status } : app))
    );
  }

  return (
    <section id="preview" className="scroll-mt-24 py-5 sm:py-6">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: "spring", bounce: 0, duration: 0.5 }}
          className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 sm:rounded-[28px] sm:p-10"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between sm:gap-5">
            <div className="space-y-1.5">
              <p className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                Live Preview
              </p>
              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
                Try the workflow
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Product feature preview"
              className="grid w-full grid-cols-3 rounded-2xl bg-[var(--surface-cream)] p-1 sm:inline-flex sm:w-auto sm:rounded-full sm:p-1.5"
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`panel-${tab.id}`}
                    id={`tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:rounded-full sm:px-4 sm:text-sm ${
                      isActive
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]"
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="preview-active-tab"
                        transition={PANEL_SPRING}
                        className="absolute inset-0 rounded-xl bg-[var(--surface-elevated)] shadow-xs sm:rounded-full"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className="relative z-10 hidden h-4 w-4 sm:block"
                      strokeWidth={2}
                    />
                    <span className="relative z-10 truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "match" ? (
              <motion.div
                key="match"
                id="panel-match"
                role="tabpanel"
                aria-labelledby="tab-match"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={PANEL_SPRING}
                className="grid gap-5 lg:grid-cols-12"
              >
                <div className="space-y-3 lg:col-span-6">
                  {SAMPLE_JOB_MATCHES.map((job) => {
                    const isSelected = job.id === selectedJob.id;
                    return (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => setSelectedJobId(job.id)}
                        className={`w-full rounded-[20px] p-4.5 text-left transition-all ${
                          isSelected
                            ? "bg-[var(--surface-cream)] ring-2 ring-[var(--accent-primary)]"
                            : "bg-[var(--surface-cream)]/65 hover:bg-[var(--surface-cream)]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-base font-semibold text-[var(--ink-primary)]">
                              {job.role}
                            </p>
                            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                              {job.company} · {job.workType}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-3 py-0.5 font-mono text-sm font-semibold text-[var(--accent-ink)]">
                            {job.matchScore}%
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-4 w-4" strokeWidth={1.8} />
                            {job.location}
                          </span>
                          <span>{job.stipendOrSalary}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col justify-between rounded-[22px] bg-[var(--surface-cream)] p-6 lg:col-span-6">
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                          {selectedJob.role}
                        </h3>
                        <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                          {selectedJob.company} · {selectedJob.location}
                        </p>
                      </div>
                      <span className="font-mono text-3xl font-semibold tracking-[-0.03em] text-[var(--accent-primary)]">
                        {selectedJob.matchScore}%
                      </span>
                    </div>

                    <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
                      {selectedJob.reason}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {selectedJob.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--tone-green-pale)] px-3 py-1 text-sm font-semibold text-[var(--status-positive)]"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                          {skill}
                        </span>
                      ))}
                      {selectedJob.growthSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-[var(--surface-elevated)] px-3 py-1 text-sm font-medium text-[var(--ink-muted)]"
                        >
                          + {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-end border-t border-[var(--border-hairline)] pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab("studio")}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4"
                    >
                      Tailor resume for this role
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : null}

            {activeTab === "studio" ? (
              <motion.div
                key="studio"
                id="panel-studio"
                role="tabpanel"
                aria-labelledby="tab-studio"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={PANEL_SPRING}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--accent-soft)]/70 px-4 py-3">
                  <p className="text-sm font-medium text-[var(--ink-primary)]">
                    Zero fabricated skills. Approve every suggestion before it
                    applies.
                  </p>
                  {hasAnyDecision ? (
                    <button
                      type="button"
                      onClick={() =>
                        setDecisions({
                          "capstone-bullet": "pending",
                          "org-bullet": "pending",
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-ink)] hover:underline underline-offset-4"
                    >
                      <Refresh className="h-4 w-4" strokeWidth={2} />
                      Reset
                    </button>
                  ) : null}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {SAMPLE_RESUME_SUGGESTIONS.map((item) => {
                    const status = decisions[item.id] ?? "pending";
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-[22px] bg-[var(--surface-cream)] p-5"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[var(--ink-secondary)]">
                              {item.section}
                            </span>
                            {status === "approved" ? (
                              <span className="rounded-full bg-[var(--tone-green-pale)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-positive)]">
                                Applied
                              </span>
                            ) : status === "dismissed" ? (
                              <span className="rounded-full bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                                Original kept
                              </span>
                            ) : (
                              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-ink)]">
                                Review
                              </span>
                            )}
                          </div>

                          {status === "approved" ? (
                            <p className="rounded-2xl bg-[var(--surface-elevated)] p-4 text-base text-[var(--ink-primary)]">
                              {item.suggested}
                            </p>
                          ) : status === "dismissed" ? (
                            <p className="rounded-2xl bg-[var(--surface-elevated)] p-4 text-base text-[var(--ink-secondary)]">
                              {item.original}
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              <p className="rounded-2xl bg-[var(--surface-elevated)]/70 p-3.5 text-sm text-[var(--ink-muted)] line-through">
                                {item.original}
                              </p>
                              <p className="rounded-2xl border border-[var(--accent-border)] bg-[var(--surface-elevated)] p-4 text-base text-[var(--ink-primary)]">
                                {item.suggested}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-5 flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDecisions((prev) => ({
                                ...prev,
                                [item.id]: "approved",
                              }))
                            }
                            aria-pressed={status === "approved"}
                            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                              status === "approved"
                                ? "bg-[var(--status-positive)] text-white"
                                : "bg-[var(--ink-primary)] text-[var(--ink-inverse)] hover:opacity-90"
                            }`}
                          >
                            <Check className="h-4 w-4" strokeWidth={2.2} />
                            {status === "approved" ? "Approved" : "Approve"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDecisions((prev) => ({
                                ...prev,
                                [item.id]: "dismissed",
                              }))
                            }
                            aria-pressed={status === "dismissed"}
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] px-4 text-sm font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
                          >
                            <Xmark className="h-4 w-4" strokeWidth={2} />
                            Keep original
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : null}

            {activeTab === "tracker" ? (
              <motion.div
                key="tracker"
                id="panel-tracker"
                role="tabpanel"
                aria-labelledby="tab-tracker"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={PANEL_SPRING}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {APPLICATION_STATUSES.map((status) => {
                    const count = applications.filter(
                      (app) => app.status === status
                    ).length;
                    return (
                      <div
                        key={status}
                        className="rounded-2xl bg-[var(--surface-cream)] px-4 py-3.5"
                      >
                        <p className="text-sm font-medium text-[var(--ink-muted)]">
                          {status}
                        </p>
                        <p className="mt-0.5 font-mono text-2xl font-semibold text-[var(--ink-primary)]">
                          {count}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-col gap-3 rounded-[20px] bg-[var(--surface-cream)] p-4.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-[var(--ink-primary)]">
                          {app.role}
                        </p>
                        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                          {app.company} · {app.location}
                        </p>
                      </div>

                      <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label={`Update status for ${app.role}`}
                      >
                        {APPLICATION_STATUSES.map((status) => {
                          const isCurrent = app.status === status;
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() =>
                                updateApplicationStatus(app.id, status)
                              }
                              aria-pressed={isCurrent}
                              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                                isCurrent
                                  ? status === "Offer"
                                    ? "bg-[var(--status-positive)] text-white"
                                    : status === "Interview"
                                      ? "bg-[var(--accent-primary)] text-[var(--ink-inverse)]"
                                      : "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                                  : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                              }`}
                            >
                              {status}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
