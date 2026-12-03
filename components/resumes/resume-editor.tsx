"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Check,
  Download,
  EditPencil,
  Eye,
  FloppyDisk,
  NavArrowDown,
  NavArrowUp,
  Plus,
  Trash,
  WarningCircle,
  Xmark,
} from "iconoir-react";
import { updateResumeAction } from "@/lib/resumes/actions";
import {
  moveItem,
  normalizeResumeSkills,
  RESUME_EXPERIENCE_TYPE_LABELS,
  RESUME_EXPERIENCE_TYPE_VALUES,
  RESUME_TEMPLATE_OPTIONS,
  type ResumeContent,
  type ResumeEducationItem,
  type ResumeExperienceItem,
  type ResumeExperienceType,
  type ResumeLink,
  type ResumeRecord,
  type ResumeTemplateKey,
} from "@/lib/resumes/schema";
import { ResumePreviewSheet } from "@/components/resumes/resume-preview-sheet";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";

interface ResumeEditorProps {
  initialResume: ResumeRecord;
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

function createClientId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none transition-colors";

const LABEL_CLASS =
  "mb-1 block text-xs font-semibold text-[var(--ink-secondary)]";

export function ResumeEditor({ initialResume }: ResumeEditorProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isSaving, startSaveTransition] = useTransition();
  const saveFeedback = useActionFeedback();
  const exportFeedback = useActionFeedback({ successDurationMs: 1400 });

  const [title, setTitle] = useState(initialResume.title);
  const [targetRole, setTargetRole] = useState(initialResume.target_role);
  const [templateKey, setTemplateKey] = useState<ResumeTemplateKey>(
    initialResume.template_key
  );
  const [content, setContent] = useState<ResumeContent>(initialResume.content);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [skillDraft, setSkillDraft] = useState("");

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({
      title: initialResume.title,
      targetRole: initialResume.target_role,
      templateKey: initialResume.template_key,
      content: initialResume.content,
    })
  );

  const [toast, setToast] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        title,
        targetRole,
        templateKey,
        content,
      }),
    [title, targetRole, templateKey, content]
  );

  const hasUnsavedChanges = currentSnapshot !== savedSnapshot;

  const showToast = useCallback(
    (kind: "success" | "error", message: string) => {
      setToast({ kind, message });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSave = useCallback(() => {
    saveFeedback.setLoading();
    startSaveTransition(async () => {
      const result = await updateResumeAction(initialResume.id, {
        title,
        targetRole,
        templateKey,
        content,
      });

      if (!result.ok) {
        saveFeedback.setError();
        showToast("error", result.error);
        return;
      }

      setTitle(result.resume.title);
      setTargetRole(result.resume.target_role);
      setTemplateKey(result.resume.template_key);
      setContent(result.resume.content);
      setSavedSnapshot(
        JSON.stringify({
          title: result.resume.title,
          targetRole: result.resume.target_role,
          templateKey: result.resume.template_key,
          content: result.resume.content,
        })
      );
      saveFeedback.setSuccess();
      showToast("success", "Resume saved.");
    });
  }, [initialResume.id, title, targetRole, templateKey, content, showToast, saveFeedback]);

  // Ctrl/Cmd + S shortcut to save cleanly
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!isSaving) {
          handleSave();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave, isSaving]);

  const handleExportPdf = () => {
    if (typeof window !== "undefined") {
      exportFeedback.setSuccess();
      window.print();
    }
  };

  // Contact helpers
  const updateContact = (
    patch: Partial<ResumeContent["contact"]>
  ) => {
    setContent((prev) => ({
      ...prev,
      contact: {
        ...prev.contact,
        ...patch,
      },
    }));
  };

  const addLink = () => {
    if (content.contact.links.length >= 6) return;
    const nextLink: ResumeLink = {
      id: createClientId("lnk"),
      label: "",
      url: "",
    };
    updateContact({ links: [...content.contact.links, nextLink] });
  };

  const updateLink = (id: string, patch: Partial<ResumeLink>) => {
    updateContact({
      links: content.contact.links.map((link) =>
        link.id === id ? { ...link, ...patch } : link
      ),
    });
  };

  const removeLink = (id: string) => {
    updateContact({
      links: content.contact.links.filter((link) => link.id !== id),
    });
  };

  // Education helpers
  const addEducation = () => {
    if (content.education.length >= 6) return;
    const item: ResumeEducationItem = {
      id: createClientId("edu"),
      school: "",
      degree: "",
      field: "",
      graduationDate: "",
      honors: "",
    };
    setContent((prev) => ({
      ...prev,
      education: [...prev.education, item],
    }));
  };

  const updateEducation = (id: string, patch: Partial<ResumeEducationItem>) => {
    setContent((prev) => ({
      ...prev,
      education: prev.education.map((edu) =>
        edu.id === id ? { ...edu, ...patch } : edu
      ),
    }));
  };

  const removeEducation = (id: string) => {
    setContent((prev) => ({
      ...prev,
      education: prev.education.filter((edu) => edu.id !== id),
    }));
  };

  const reorderEducation = (fromIndex: number, toIndex: number) => {
    setContent((prev) => ({
      ...prev,
      education: moveItem(prev.education, fromIndex, toIndex),
    }));
  };

  // Experience helpers
  const addExperience = () => {
    if (content.experience.length >= 16) return;
    const item: ResumeExperienceItem = {
      id: createClientId("exp"),
      type: "project",
      title: "",
      organization: "",
      location: "",
      startDate: "",
      endDate: "",
      bullets: [""],
    };
    setContent((prev) => ({
      ...prev,
      experience: [...prev.experience, item],
    }));
  };

  const updateExperience = (
    id: string,
    patch: Partial<ResumeExperienceItem>
  ) => {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) =>
        exp.id === id ? { ...exp, ...patch } : exp
      ),
    }));
  };

  const removeExperience = (id: string) => {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.filter((exp) => exp.id !== id),
    }));
  };

  const reorderExperience = (fromIndex: number, toIndex: number) => {
    setContent((prev) => ({
      ...prev,
      experience: moveItem(prev.experience, fromIndex, toIndex),
    }));
  };

  const addBullet = (expId: string) => {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) =>
        exp.id === expId && exp.bullets.length < 10
          ? { ...exp, bullets: [...exp.bullets, ""] }
          : exp
      ),
    }));
  };

  const updateBullet = (expId: string, bulletIndex: number, value: string) => {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) => {
        if (exp.id !== expId) return exp;
        const nextBullets = [...exp.bullets];
        nextBullets[bulletIndex] = value;
        return { ...exp, bullets: nextBullets };
      }),
    }));
  };

  const removeBullet = (expId: string, bulletIndex: number) => {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) => {
        if (exp.id !== expId) return exp;
        return {
          ...exp,
          bullets: exp.bullets.filter((_, idx) => idx !== bulletIndex),
        };
      }),
    }));
  };

  const reorderBullet = (
    expId: string,
    fromIndex: number,
    toIndex: number
  ) => {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) =>
        exp.id === expId
          ? { ...exp, bullets: moveItem(exp.bullets, fromIndex, toIndex) }
          : exp
      ),
    }));
  };

  // Skills helpers
  const commitSkills = (rawInput: string) => {
    const parts = rawInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setContent((prev) => ({
      ...prev,
      skills: normalizeResumeSkills([...prev.skills, ...parts]),
    }));
    setSkillDraft("");
  };

  const removeSkill = (skillToRemove: string) => {
    setContent((prev) => ({
      ...prev,
      skills: prev.skills.filter((skill) => skill !== skillToRemove),
    }));
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div
        className="no-print rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4 sm:p-5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Link
              href="/app/resumes"
              aria-label="Back to Resumes"
              className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-xl">
                  {title.trim() || "Untitled Resume"}
                </h1>
                {hasUnsavedChanges ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                    Unsaved changes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-positive-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-positive)]">
                    <Check className="h-3 w-3" strokeWidth={2.4} />
                    Saved
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {targetRole.trim()
                  ? `Tailored for ${targetRole.trim()}`
                  : "Live ATS preview · Press Ctrl/Cmd+S to save"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Template Switcher */}
            <div
              role="radiogroup"
              aria-label="Resume template"
              className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-1"
            >
              {RESUME_TEMPLATE_OPTIONS.map((tpl) => {
                const active = templateKey === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    role="radio"
                    data-cuelume-select=""
                    aria-checked={active}
                    onClick={() => setTemplateKey(tpl.id)}
                    className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="resume-template-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.14 }
                            : SPRING_TRANSITION
                        }
                        className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{tpl.label}</span>
                  </button>
                );
              })}
            </div>

            <ActionButton
              type="button"
              onClick={handleSave}
              status={saveFeedback.status}
              loading={isSaving}
              idleIcon={<FloppyDisk className="h-4 w-4 shrink-0" strokeWidth={2} />}
              loadingLabel="Saving…"
              successLabel="Saved"
              errorLabel="Failed"
              emphasis="strong"
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-cream)] disabled:opacity-60"
            >
              Save
            </ActionButton>

            <ActionButton
              type="button"
              onClick={handleExportPdf}
              status={exportFeedback.status}
              idleIcon={<Download className="h-4 w-4 shrink-0" strokeWidth={2} />}
              successLabel="Ready"
              title="Opens your browser print dialog — choose 'Save as PDF' for a crisp, selectable ATS PDF."
              className="rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)]"
            >
              Export PDF
            </ActionButton>
          </div>
        </div>
      </div>

      {/* Mobile Edit / Preview Segmented Toggle */}
      <div className="no-print flex justify-center lg:hidden">
        <div
          role="tablist"
          aria-label="Resume view mode"
          className="inline-grid w-full max-w-xs grid-cols-2 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-1"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          {(
            [
              { id: "edit", label: "Edit", icon: EditPencil },
              { id: "preview", label: "Preview", icon: Eye },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`relative flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "text-[var(--accent-ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="resume-mobile-tab"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.14 }
                        : SPRING_TRANSITION
                    }
                    className="absolute inset-0 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)]"
                  />
                ) : null}
                <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={2} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Split-Pane Editor (Left) & Live Paper Preview (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-start">
        {/* Left: Structured Form Sections */}
        <div
          className={`no-print min-w-0 space-y-5 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          {/* 1. Resume Details */}
          <section
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <h2 className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Resume Details
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="resume-title" className={LABEL_CLASS}>
                  Resume title
                </label>
                <input
                  id="resume-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Software Engineer Intern — 2026"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="resume-target-role" className={LABEL_CLASS}>
                  Target role (optional)
                </label>
                <input
                  id="resume-target-role"
                  type="text"
                  maxLength={120}
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Frontend Developer Intern"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          {/* 2. Contact & Links */}
          <section
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Contact &amp; Links
              </h2>
              <button
                type="button"
                onClick={addLink}
                disabled={content.contact.links.length >= 6}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Add link</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-fullname" className={LABEL_CLASS}>
                  Full name
                </label>
                <input
                  id="contact-fullname"
                  type="text"
                  maxLength={100}
                  value={content.contact.fullName}
                  onChange={(e) => updateContact({ fullName: e.target.value })}
                  placeholder="Juan Dela Cruz"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-email" className={LABEL_CLASS}>
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  maxLength={120}
                  value={content.contact.email}
                  onChange={(e) => updateContact({ email: e.target.value })}
                  placeholder="you@university.edu.ph"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-phone" className={LABEL_CLASS}>
                  Phone
                </label>
                <input
                  id="contact-phone"
                  type="text"
                  maxLength={40}
                  value={content.contact.phone}
                  onChange={(e) => updateContact({ phone: e.target.value })}
                  placeholder="+63 917 000 0000"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-location" className={LABEL_CLASS}>
                  Location
                </label>
                <input
                  id="contact-location"
                  type="text"
                  maxLength={120}
                  value={content.contact.location}
                  onChange={(e) => updateContact({ location: e.target.value })}
                  placeholder="Metro Manila, Philippines"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {content.contact.links.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Portfolio / Profiles
                </p>
                {content.contact.links.map((link) => (
                  <div
                    key={link.id}
                    className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-3 sm:grid-cols-[130px_minmax(0,1fr)_auto]"
                  >
                    <input
                      type="text"
                      maxLength={40}
                      value={link.label}
                      onChange={(e) =>
                        updateLink(link.id, { label: e.target.value })
                      }
                      placeholder="GitHub"
                      aria-label="Link label"
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                    <input
                      type="url"
                      maxLength={300}
                      value={link.url}
                      onChange={(e) =>
                        updateLink(link.id, { url: e.target.value })
                      }
                      placeholder="https://github.com/username"
                      aria-label="Link URL"
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeLink(link.id)}
                      aria-label="Remove link"
                      className="inline-flex h-8 w-8 items-center justify-center justify-self-end rounded-xl text-[var(--ink-muted)] transition-colors hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)]"
                    >
                      <Trash className="h-4 w-4" strokeWidth={1.9} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* 3. Summary */}
          <section
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="resume-summary"
                className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
              >
                Summary
              </label>
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {content.summary.length}/800
              </span>
            </div>
            <textarea
              id="resume-summary"
              rows={3}
              maxLength={800}
              value={content.summary}
              onChange={(e) =>
                setContent((prev) => ({ ...prev, summary: e.target.value }))
              }
              placeholder="2–3 concise sentences highlighting your degree, key strengths, and the role you're targeting."
              className={`${INPUT_CLASS} mt-3 resize-y`}
            />
          </section>

          {/* 4. Education */}
          <section
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Education
              </h2>
              <button
                type="button"
                onClick={addEducation}
                disabled={content.education.length >= 6}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Add education</span>
              </button>
            </div>

            {content.education.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-[var(--border-strong)] px-4 py-4 text-xs text-[var(--ink-muted)]">
                No education entries yet. Add your university, program, and
                expected graduation year.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {content.education.map((edu, index) => (
                  <div
                    key={edu.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                        Education #{index + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => reorderEducation(index, index - 1)}
                          disabled={index === 0}
                          aria-label="Move education up"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
                        >
                          <NavArrowUp className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => reorderEducation(index, index + 1)}
                          disabled={index === content.education.length - 1}
                          aria-label="Move education down"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
                        >
                          <NavArrowDown className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEducation(edu.id)}
                          aria-label="Remove education"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)]"
                        >
                          <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>University / School</label>
                        <input
                          type="text"
                          maxLength={160}
                          value={edu.school}
                          onChange={(e) =>
                            updateEducation(edu.id, { school: e.target.value })
                          }
                          placeholder="University of the Philippines Diliman"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Degree</label>
                        <input
                          type="text"
                          maxLength={160}
                          value={edu.degree}
                          onChange={(e) =>
                            updateEducation(edu.id, { degree: e.target.value })
                          }
                          placeholder="BS Computer Science"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Graduation date</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={edu.graduationDate}
                          onChange={(e) =>
                            updateEducation(edu.id, {
                              graduationDate: e.target.value,
                            })
                          }
                          placeholder="Expected June 2026"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>
                          Honors, GWA / GPA, or relevant coursework (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={160}
                          value={edu.honors}
                          onChange={(e) =>
                            updateEducation(edu.id, { honors: e.target.value })
                          }
                          placeholder="University Scholar · Relevant Coursework: Data Structures, Web Engineering"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Experience & Projects */}
          <section
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Experience &amp; Projects
              </h2>
              <button
                type="button"
                onClick={addExperience}
                disabled={content.experience.length >= 16}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Add entry</span>
              </button>
            </div>

            {content.experience.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-[var(--border-strong)] px-4 py-4 text-xs text-[var(--ink-muted)]">
                No experiences yet. Add your real internships, capstone
                projects, part-time work, or student org roles.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {content.experience.map((exp, index) => (
                  <div
                    key={exp.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                        Entry #{index + 1} ·{" "}
                        {RESUME_EXPERIENCE_TYPE_LABELS[exp.type]}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => reorderExperience(index, index - 1)}
                          disabled={index === 0}
                          aria-label="Move experience up"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
                        >
                          <NavArrowUp className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => reorderExperience(index, index + 1)}
                          disabled={index === content.experience.length - 1}
                          aria-label="Move experience down"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
                        >
                          <NavArrowDown className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExperience(exp.id)}
                          aria-label="Remove experience"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)]"
                        >
                          <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={LABEL_CLASS}>Type</label>
                        <select
                          value={exp.type}
                          onChange={(e) =>
                            updateExperience(exp.id, {
                              type: e.target.value as ResumeExperienceType,
                            })
                          }
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        >
                          {RESUME_EXPERIENCE_TYPE_VALUES.map((typeValue) => (
                            <option key={typeValue} value={typeValue}>
                              {RESUME_EXPERIENCE_TYPE_LABELS[typeValue]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          Role or project title
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={exp.title}
                          onChange={(e) =>
                            updateExperience(exp.id, { title: e.target.value })
                          }
                          placeholder="Software Engineering Intern"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          Company / Organization
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={exp.organization}
                          onChange={(e) =>
                            updateExperience(exp.id, {
                              organization: e.target.value,
                            })
                          }
                          placeholder="Acme Tech PH"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          Location (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={exp.location}
                          onChange={(e) =>
                            updateExperience(exp.id, {
                              location: e.target.value,
                            })
                          }
                          placeholder="Makati / Remote"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Start date</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={exp.startDate}
                          onChange={(e) =>
                            updateExperience(exp.id, {
                              startDate: e.target.value,
                            })
                          }
                          placeholder="Jun 2025"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>End date</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={exp.endDate}
                          onChange={(e) =>
                            updateExperience(exp.id, {
                              endDate: e.target.value,
                            })
                          }
                          placeholder="Aug 2025 or Present"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Bullets */}
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                          Impact bullets ({exp.bullets.length}/10)
                        </span>
                        <button
                          type="button"
                          onClick={() => addBullet(exp.id)}
                          disabled={exp.bullets.length >= 10}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] disabled:opacity-45"
                        >
                          <Plus className="h-3 w-3" strokeWidth={2.2} />
                          <span>Add bullet</span>
                        </button>
                      </div>

                      {exp.bullets.map((bullet, bulletIdx) => (
                        <div
                          key={`${exp.id}-bullet-${bulletIdx}`}
                          className="flex items-start gap-1.5"
                        >
                          <textarea
                            rows={2}
                            maxLength={320}
                            value={bullet}
                            onChange={(e) =>
                              updateBullet(exp.id, bulletIdx, e.target.value)
                            }
                            placeholder="Built a responsive React dashboard that reduced reporting time for 40+ student org members."
                            aria-label={`Bullet ${bulletIdx + 1}`}
                            className="min-w-0 flex-1 resize-y rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent-primary)] focus:outline-none"
                          />
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                reorderBullet(exp.id, bulletIdx, bulletIdx - 1)
                              }
                              disabled={bulletIdx === 0}
                              aria-label="Move bullet up"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                            >
                              <NavArrowUp className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reorderBullet(exp.id, bulletIdx, bulletIdx + 1)
                              }
                              disabled={bulletIdx === exp.bullets.length - 1}
                              aria-label="Move bullet down"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                            >
                              <NavArrowDown className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeBullet(exp.id, bulletIdx)}
                              aria-label="Remove bullet"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)]"
                            >
                              <Xmark className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 6. Skills */}
          <section
            className="rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Skills
              </h2>
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {content.skills.length}/40
              </span>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                maxLength={120}
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    commitSkills(skillDraft);
                  }
                }}
                placeholder="Type a skill and press Enter (e.g. TypeScript, Figma, SQL)"
                aria-label="Add skill"
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => commitSkills(skillDraft)}
                disabled={!skillDraft.trim() || content.skills.length >= 40}
                className="shrink-0 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
              >
                Add
              </button>
            </div>

            {content.skills.length > 0 ? (
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {content.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3 py-1 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="rounded-full text-[var(--ink-muted)] transition-colors hover:text-[var(--status-danger)]"
                    >
                      <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[var(--ink-muted)]">
                Add your real tools, languages, frameworks, or domain skills.
              </p>
            )}
          </section>
        </div>

        {/* Right: Sticky Live A4/Letter Paper Preview (always mounted for crisp printing) */}
        <div
          className={`min-w-0 lg:sticky lg:top-6 ${
            mobileTab === "preview" ? "block" : "hidden lg:block print:block"
          }`}
        >
          <div className="no-print mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[var(--ink-secondary)]">
              Live Preview ·{" "}
              {templateKey === "modern-minimal" ? "Modern Minimal" : "Clean ATS"}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              Selectable vector PDF via Export PDF
            </span>
          </div>

          <ResumePreviewSheet
            content={content}
            templateKey={templateKey}
            targetRole={targetRole}
          />
        </div>
      </div>

      {/* Floating Toast Feedback */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            role="status"
            aria-live="polite"
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }
            }
            animate={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={
              prefersReducedMotion ? { duration: 0.14 } : SPRING_TRANSITION
            }
            style={{ boxShadow: "var(--shadow-modal)" }}
            className={`no-print fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold sm:right-6 sm:bottom-6 ${
              toast.kind === "success"
                ? "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--status-positive)]"
                : "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
            }`}
          >
            {toast.kind === "success" ? (
              <Check className="h-4 w-4 shrink-0" strokeWidth={2.3} />
            ) : (
              <WarningCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
