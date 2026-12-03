"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CloudUpload,
  Page,
  PasteClipboard,
  ShieldCheck,
  Spark,
  Suitcase,
  WarningTriangle,
} from "iconoir-react";
import type { ResumeRecord } from "@/lib/resumes/schema";
import type { StudioJobOption } from "@/lib/ai/queries";
import {
  analyzeResumeForJobAction,
  applyAiSuggestionsAction,
} from "@/lib/ai/actions";
import {
  MAX_JOB_DESCRIPTION_LENGTH,
  MIN_JOB_DESCRIPTION_LENGTH,
  type AiAnalysisResponse,
  type AiTailoringSessionRecord,
  type ApplySuggestionsMode,
} from "@/lib/ai/schemas";
import { ReviewDiffPanel } from "@/components/studio/review-diff-panel";
import { RecentSessionsList } from "@/components/studio/recent-sessions-list";
import { ResumeHubTabs } from "@/components/studio/resume-hub-tabs";
import { UploadCvModal } from "@/components/resumes/upload-cv-modal";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { playCue } from "@/lib/sound/cuelume";

interface StudioWorkspaceProps {
  initialResumes: ResumeRecord[];
  jobs: StudioJobOption[];
  initialSessions: AiTailoringSessionRecord[];
  initialJobId: string | null;
  hasGeminiConfigured: boolean;
}

type JobSourceMode = "discovery" | "paste";

const SPRING_SOFT = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.36,
};

const PILL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

function buildJobDescriptionFromListing(job: StudioJobOption): string {
  const parts: string[] = [
    `${job.title} at ${job.company}`,
    `Location: ${job.location} (${job.workMode}, ${job.employmentType})`,
  ];

  if (job.requiredSkills.length > 0) {
    parts.push(`Required Skills: ${job.requiredSkills.join(", ")}`);
  }

  if (job.niceToHaveSkills.length > 0) {
    parts.push(`Nice to Have: ${job.niceToHaveSkills.join(", ")}`);
  }

  if (job.description.trim()) {
    parts.push("", job.description.trim());
  }

  return parts.join("\n");
}

export function StudioWorkspace({
  initialResumes,
  jobs,
  initialSessions,
  initialJobId,
  hasGeminiConfigured,
}: StudioWorkspaceProps) {
  const prefersReducedMotion = useReducedMotion();

  const [resumes, setResumes] = useState<ResumeRecord[]>(initialResumes);
  const [uploadCvOpen, setUploadCvOpen] = useState(false);
  const [sessions, setSessions] =
    useState<AiTailoringSessionRecord[]>(initialSessions);

  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    () => initialResumes[0]?.id ?? ""
  );

  const matchedInitialJob = useMemo(
    () =>
      initialJobId
        ? jobs.find((item) => item.id === initialJobId) ?? null
        : null,
    [initialJobId, jobs]
  );

  const [sourceMode, setSourceMode] = useState<JobSourceMode>(() =>
    jobs.length > 0 ? "discovery" : "paste"
  );

  const [selectedJobId, setSelectedJobId] = useState<string>(
    () => matchedInitialJob?.id ?? jobs[0]?.id ?? ""
  );
  const [pastedJobTitle, setPastedJobTitle] = useState("");
  const [pastedJobDescription, setPastedJobDescription] = useState("");

  // Analysis & Review Diff state
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeAnalysis, setActiveAnalysis] =
    useState<AiAnalysisResponse | null>(null);
  const [activeResumeIdForReview, setActiveResumeIdForReview] =
    useState<string>("");
  const [activeJobTitleForReview, setActiveJobTitleForReview] =
    useState<string>("");
  const [approvedIds, setApprovedIds] = useState<Set<string>>(new Set());

  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyingMode, setApplyingMode] =
    useState<ApplySuggestionsMode | null>(null);
  const [appliedResult, setAppliedResult] = useState<{
    resumeId: string;
    resumeTitle: string;
    appliedCount: number;
    mode: ApplySuggestionsMode;
  } | null>(null);

  const [isAnalyzing, startAnalyzeTransition] = useTransition();
  const [isApplying, startApplyTransition] = useTransition();
  const analyzeFeedback = useActionFeedback();

  const resumeTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const resume of resumes) {
      map.set(resume.id, resume.title);
    }
    return map;
  }, [resumes]);

  const selectedResume = useMemo(
    () => resumes.find((item) => item.id === selectedResumeId) ?? null,
    [resumes, selectedResumeId]
  );

  const selectedJob = useMemo(
    () => jobs.find((item) => item.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const activeJobDescription =
    sourceMode === "discovery"
      ? selectedJob
        ? buildJobDescriptionFromListing(selectedJob)
        : ""
      : pastedJobDescription;

  const activeJobTitle =
    sourceMode === "discovery"
      ? selectedJob
        ? `${selectedJob.title} — ${selectedJob.company}`
        : ""
      : pastedJobTitle.trim();

  const canAnalyze =
    Boolean(selectedResume) &&
    activeJobDescription.trim().length >= MIN_JOB_DESCRIPTION_LENGTH &&
    !isAnalyzing;

  function handleAnalyze() {
    if (!selectedResume) return;

    setAnalyzeError(null);
    setApplyError(null);
    setAppliedResult(null);
    analyzeFeedback.setLoading();

    const payload = {
      resumeId: selectedResume.id,
      jobId: sourceMode === "discovery" && selectedJob ? selectedJob.id : null,
      jobTitle: activeJobTitle,
      jobDescription: activeJobDescription,
    };

    startAnalyzeTransition(async () => {
      const result = await analyzeResumeForJobAction(payload);

      if (!result.ok) {
        setAnalyzeError(result.error);
        analyzeFeedback.setError();
        return;
      }

      analyzeFeedback.setSuccess();
      playCue("ready");
      setActiveAnalysis(result.analysis);
      setActiveResumeIdForReview(selectedResume.id);
      setActiveJobTitleForReview(activeJobTitle || "Target Role");
      setApprovedIds(new Set());

      if (result.session) {
        setActiveSessionId(result.session.id);
        setSessions((prev) => [
          result.session!,
          ...prev.filter((item) => item.id !== result.session!.id),
        ].slice(0, 10));
      } else {
        setActiveSessionId(null);
      }
    });
  }

  function handleToggleApprove(id: string) {
    setApplyError(null);
    setAppliedResult(null);
    setApprovedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleApproveAll() {
    if (!activeAnalysis) return;
    setApplyError(null);
    setAppliedResult(null);
    setApprovedIds(new Set(activeAnalysis.suggestions.map((item) => item.id)));
  }

  function handleKeepAllOriginal() {
    setApplyError(null);
    setAppliedResult(null);
    setApprovedIds(new Set());
  }

  function handleApply(mode: ApplySuggestionsMode) {
    if (!activeAnalysis || !activeResumeIdForReview) return;

    const approvedSuggestions = activeAnalysis.suggestions.filter((item) =>
      approvedIds.has(item.id)
    );
    if (approvedSuggestions.length === 0) {
      setApplyError("Approve at least one suggestion before applying.");
      return;
    }

    setApplyError(null);
    setAppliedResult(null);
    setApplyingMode(mode);

    startApplyTransition(async () => {
      const result = await applyAiSuggestionsAction({
        resumeId: activeResumeIdForReview,
        mode,
        approvedSuggestions,
        jobTitle: activeJobTitleForReview,
      });

      setApplyingMode(null);

      if (!result.ok) {
        setApplyError(result.error);
        playCue("error");
        return;
      }

      setResumes((prev) => {
        const exists = prev.some((item) => item.id === result.resume.id);
        if (exists) {
          return prev.map((item) =>
            item.id === result.resume.id ? result.resume : item
          );
        }
        return [result.resume, ...prev];
      });

      setAppliedResult({
        resumeId: result.resume.id,
        resumeTitle: result.resume.title,
        appliedCount: result.appliedCount,
        mode: result.mode,
      });
    });
  }

  function handleSelectRecentSession(session: AiTailoringSessionRecord) {
    setAnalyzeError(null);
    setApplyError(null);
    setAppliedResult(null);
    setActiveSessionId(session.id);
    setActiveAnalysis(session.analysis);
    setActiveResumeIdForReview(session.resume_id);
    setActiveJobTitleForReview(session.job_title || "Target Role");
    setApprovedIds(new Set());

    if (resumes.some((r) => r.id === session.resume_id)) {
      setSelectedResumeId(session.resume_id);
    }
  }

  const reviewResumeTitle =
    resumeTitleById.get(activeResumeIdForReview) ??
    selectedResume?.title ??
    "Selected Resume";

  return (
    <div className="space-y-6 pb-12">
      {/* Editorial Header matching Home & Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            AI resume
          </h1>
          <p className="max-w-xl text-sm text-[var(--ink-muted)]">
            Tailor your real resume for every role with Gemini — grounded
            strictly in your verified work and always requiring your approval.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[var(--surface-cream)] px-4 py-2 text-xs font-semibold text-[var(--ink-secondary)] sm:self-auto">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#34a45d]"
            strokeWidth={2}
          />
          <span>Human approval required</span>
        </div>
      </div>

      {/* Unified AI Tailor | My Resumes Switcher + Upload CV CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ResumeHubTabs active="studio" />

        <button
          type="button"
          onClick={() => setUploadCvOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
        >
          <CloudUpload className="h-4 w-4" strokeWidth={2} />
          <span>Upload CV (PDF)</span>
        </button>
      </div>

      {!hasGeminiConfigured ? (
        <div className="flex items-start gap-2.5 rounded-[20px] bg-[var(--surface-cream)] px-5 py-3.5 text-xs text-[var(--ink-secondary)]">
          <WarningTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-primary)]"
            strokeWidth={2}
          />
          <span>
            <strong className="font-semibold text-[var(--ink-primary)]">
              Server API key needed:{" "}
            </strong>
            Set <code className="font-mono">GEMINI_API_KEY</code> in{" "}
            <code className="font-mono">.env.local</code> on the server to run
            live Gemini analyses. Your key is never exposed to the browser.
          </span>
        </div>
      ) : null}

      {/* Stage 1: Warm Cream Setup Bento Card */}
      <motion.section
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_SOFT, delay: prefersReducedMotion ? 0 : 0.04 }}
        aria-label="Tailoring Setup"
        className="rounded-[22px] bg-[var(--surface-cream)] p-5 sm:p-6"
      >
        {resumes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[18px] bg-[var(--surface-elevated)] px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-cream)] text-[var(--ink-primary)]">
              <Page className="h-6 w-6" strokeWidth={1.8} />
            </div>
            <h2 className="mt-4 text-base font-semibold text-[var(--ink-primary)]">
              Create your first resume to start tailoring
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--ink-muted)]">
              AI Resume Studio works directly with your saved resumes so every
              suggestion stays grounded in your real education, projects, and
              internships.
            </p>
            <Link
              href="/app/resumes"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
            >
              <span>Go to My Resumes</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step 1: Pick Resume */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="studio-resume-select"
                  className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]"
                >
                  1. Choose your resume
                </label>
                <Link
                  href="/app/resumes"
                  className="text-xs font-semibold text-[var(--ink-primary)] underline-offset-2 hover:underline"
                >
                  Manage resumes →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {resumes.map((resume) => {
                  const isSelected = resume.id === selectedResumeId;
                  return (
                    <button
                      key={resume.id}
                      type="button"
                      onClick={() => {
                        setSelectedResumeId(resume.id);
                        setAnalyzeError(null);
                      }}
                      className={`flex flex-col items-start rounded-[18px] bg-[var(--surface-elevated)] p-4 text-left transition-all ${
                        isSelected
                          ? "ring-2 ring-[var(--ink-primary)]"
                          : "hover:ring-1 hover:ring-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="line-clamp-1 text-sm font-semibold text-[var(--ink-primary)]">
                          {resume.title}
                        </span>
                        {resume.is_primary ? (
                          <span className="shrink-0 rounded-full bg-[#dff3e7] px-2 py-0.5 text-[10px] font-semibold text-[#17643a]">
                            Primary
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-muted)]">
                        {resume.target_role || "General role"}
                      </p>
                      <p className="mt-2 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                        {resume.content.experience.length} exp ·{" "}
                        {resume.content.skills.length} skills
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Job Source Toggle */}
            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)]">
                  2. Target job description
                </span>

                <div
                  role="tablist"
                  aria-label="Job description source"
                  className="inline-flex w-full items-center rounded-full bg-[var(--surface-elevated)] p-1 sm:w-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceMode === "discovery"}
                    onClick={() => {
                      setSourceMode("discovery");
                      setAnalyzeError(null);
                    }}
                    className={`relative flex-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:flex-none ${
                      sourceMode === "discovery"
                        ? "text-[var(--ink-inverse)]"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {sourceMode === "discovery" ? (
                      <motion.span
                        layoutId="studio-source-tab"
                        transition={PILL_SPRING}
                        className="absolute inset-0 rounded-full bg-[var(--ink-primary)]"
                      />
                    ) : null}
                    <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                      <Suitcase className="h-3.5 w-3.5" strokeWidth={2} />
                      Job Discovery
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceMode === "paste"}
                    onClick={() => {
                      setSourceMode("paste");
                      setAnalyzeError(null);
                    }}
                    className={`relative flex-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:flex-none ${
                      sourceMode === "paste"
                        ? "text-[var(--ink-inverse)]"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {sourceMode === "paste" ? (
                      <motion.span
                        layoutId="studio-source-tab"
                        transition={PILL_SPRING}
                        className="absolute inset-0 rounded-full bg-[var(--ink-primary)]"
                      />
                    ) : null}
                    <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                      <PasteClipboard className="h-3.5 w-3.5" strokeWidth={2} />
                      Paste a Job Description
                    </span>
                  </button>
                </div>
              </div>

              {sourceMode === "discovery" ? (
                jobs.length === 0 ? (
                  <div className="rounded-[18px] bg-[var(--surface-elevated)] p-4 text-xs text-[var(--ink-muted)]">
                    No active listings found in Job Discovery right now. Switch
                    to &ldquo;Paste a Job Description&rdquo; to tailor for any
                    posting.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <select
                      id="studio-job-select"
                      aria-label="Select a job from Job Discovery"
                      value={selectedJobId}
                      onChange={(e) => {
                        setSelectedJobId(e.target.value);
                        setAnalyzeError(null);
                      }}
                      className="w-full rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)] outline-none transition focus:border-[var(--ink-primary)]"
                    >
                      {jobs.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.title} — {job.company} ({job.location})
                        </option>
                      ))}
                    </select>

                    {selectedJob ? (
                      <div className="rounded-[18px] bg-[var(--surface-elevated)] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[var(--ink-primary)]">
                              {selectedJob.title}
                            </p>
                            <p className="text-xs text-[var(--ink-muted)]">
                              {selectedJob.company} · {selectedJob.location} ·{" "}
                              {selectedJob.workMode}
                            </p>
                          </div>
                          <Link
                            href={`/app/jobs?selected=${selectedJob.id}`}
                            className="text-xs font-semibold text-[var(--ink-primary)] underline-offset-2 hover:underline"
                          >
                            View listing →
                          </Link>
                        </div>

                        {selectedJob.requiredSkills.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {selectedJob.requiredSkills
                              .slice(0, 8)
                              .map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                                >
                                  {skill}
                                </span>
                              ))}
                          </div>
                        ) : null}

                        <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {selectedJob.description}
                        </p>
                      </div>
                    ) : null}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="studio-paste-title"
                      className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Role &amp; Company (optional)
                    </label>
                    <input
                      id="studio-paste-title"
                      type="text"
                      value={pastedJobTitle}
                      onChange={(e) => setPastedJobTitle(e.target.value)}
                      maxLength={160}
                      placeholder="e.g., Frontend Engineering Intern — Maya"
                      className="w-full rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] outline-none transition focus:border-[var(--ink-primary)]"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="studio-paste-jd"
                        className="text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        Job Description
                      </label>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {pastedJobDescription.length.toLocaleString()} /{" "}
                        {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()}
                      </span>
                    </div>
                    <textarea
                      id="studio-paste-jd"
                      rows={6}
                      value={pastedJobDescription}
                      onChange={(e) => {
                        setPastedJobDescription(
                          e.target.value.slice(0, MAX_JOB_DESCRIPTION_LENGTH)
                        );
                        setAnalyzeError(null);
                      }}
                      placeholder="Paste the job responsibilities, requirements, and qualifications here (at least 30 characters)…"
                      className="w-full resize-y rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-3 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] outline-none transition focus:border-[var(--ink-primary)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Error Alert */}
            {analyzeError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[16px] border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)]/75 px-4 py-3 text-xs font-medium text-[var(--status-danger)]"
              >
                <WarningTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={2}
                />
                <span>{analyzeError}</span>
              </div>
            ) : null}

            {/* Analyze CTA Row */}
            <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[var(--ink-muted)]">
                Job descriptions are treated as untrusted input and isolated
                from your verified profile data.
              </p>

              <ActionButton
                type="button"
                onClick={handleAnalyze}
                status={analyzeFeedback.status}
                loading={isAnalyzing}
                disabled={!canAnalyze}
                playLoadingSound
                idleIcon={<Spark className="h-4 w-4 shrink-0" strokeWidth={2} />}
                loadingLabel="Analyzing with Gemini…"
                successLabel="Analysis ready"
                errorLabel="Failed"
                emphasis="strong"
                className="h-11 shrink-0 rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-50"
              >
                Analyze with Gemini
              </ActionButton>
            </div>
          </div>
        )}
      </motion.section>

      {/* Stage 2: Animated Loading Skeleton */}
      <AnimatePresence mode="wait">
        {isAnalyzing ? (
          <motion.section
            key="studio-loading"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={SPRING_SOFT}
            aria-live="polite"
            className="space-y-4 rounded-[22px] border border-[var(--accent-border)] bg-[var(--surface-elevated)] p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Spark className="h-5 w-5 animate-pulse" strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Analyzing resume alignment with Gemini…
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Checking your real experience against the role and spotting
                  honest skill gaps.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-2">
              <div className="h-28 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
              <div className="h-28 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
            </div>
            <div className="h-24 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
          </motion.section>
        ) : activeAnalysis ? (
          <ReviewDiffPanel
            key={activeSessionId ?? "active-analysis"}
            analysis={activeAnalysis}
            resumeTitle={reviewResumeTitle}
            jobTitle={activeJobTitleForReview}
            approvedIds={approvedIds}
            onToggleApprove={handleToggleApprove}
            onApproveAll={handleApproveAll}
            onKeepAllOriginal={handleKeepAllOriginal}
            onApply={handleApply}
            isApplying={isApplying}
            applyingMode={applyingMode}
            applyError={applyError}
            appliedResult={appliedResult}
          />
        ) : null}
      </AnimatePresence>

      {/* Recent Tailoring Sessions */}
      <RecentSessionsList
        sessions={sessions}
        activeSessionId={activeSessionId}
        resumeTitleById={resumeTitleById}
        onSelectSession={handleSelectRecentSession}
      />

      <UploadCvModal
        open={uploadCvOpen}
        onClose={() => setUploadCvOpen(false)}
        onResumeCreated={(created) => {
          setResumes((prev) => [created, ...prev]);
          setSelectedResumeId(created.id);
        }}
      />
    </div>
  );
}
