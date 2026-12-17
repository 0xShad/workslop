"use client";

import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckCircle,
  EditPencil,
  FloppyDisk,
  GraduationCap,
  Plus,
  Spark,
  Suitcase,
  Trash,
  User,
  WarningCircle,
  Xmark,
} from "iconoir-react";
import { AvatarUploadCard } from "@/components/profile/avatar-upload-card";
import { TagInput } from "@/components/profile/tag-input";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  addExperienceAction,
  deleteExperienceAction,
  updateExperienceAction,
  updateProfileAction,
} from "@/lib/profile/actions";
import {
  CAREER_STAGE_OPTIONS,
  EXPERIENCE_TYPE_OPTIONS,
  type CareerStageValue,
  type ExperienceRecord,
  type ExperienceTypeValue,
  type ProfileRecord,
} from "@/lib/profile/schemas";

interface ProfileEditorProps {
  initialProfile: ProfileRecord;
  initialExperiences: ExperienceRecord[];
  userEmail?: string;
}

const EXPERIENCE_TYPE_LABELS: Record<ExperienceTypeValue, string> = {
  internship: "Internship",
  project: "Project",
  org: "Student Org",
  work: "Work",
};

const ROLE_SUGGESTIONS = [
  "Software Engineer Intern",
  "Frontend Developer",
  "Full-Stack Developer",
  "Data Analyst",
  "UI/UX Designer",
  "QA Engineer",
] as const;

const SKILL_SUGGESTIONS = [
  "TypeScript",
  "React",
  "Next.js",
  "Python",
  "SQL",
  "Figma",
  "Node.js",
  "Git",
] as const;

interface ExperienceDraft {
  id?: string;
  type: ExperienceTypeValue;
  title: string;
  organization: string;
  startDate: string;
  endDate: string;
  bullets: string[];
  skillsUsed: string[];
}

function emptyDraft(): ExperienceDraft {
  return {
    type: "project",
    title: "",
    organization: "",
    startDate: "",
    endDate: "",
    bullets: [""],
    skillsUsed: [],
  };
}

export function ProfileEditor({
  initialProfile,
  initialExperiences,
  userEmail,
}: ProfileEditorProps) {
  const prefersReducedMotion = useReducedMotion();

  // Profile form state
  const [fullName, setFullName] = useState(initialProfile.full_name || "");
  const [careerStage, setCareerStage] = useState<CareerStageValue>(
    initialProfile.career_stage ?? "student_intern"
  );
  const [university, setUniversity] = useState(initialProfile.university || "");
  const [degree, setDegree] = useState(initialProfile.degree || "");
  const [graduationYear, setGraduationYear] = useState(
    initialProfile.graduation_year ? String(initialProfile.graduation_year) : ""
  );
  const [location, setLocation] = useState(initialProfile.location || "");
  const [targetRoles, setTargetRoles] = useState<string[]>(
    initialProfile.target_roles ?? []
  );
  const [skills, setSkills] = useState<string[]>(initialProfile.skills ?? []);
  const [bio, setBio] = useState(initialProfile.bio || "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isSavingProfile, startSavingProfile] = useTransition();
  const profileSaveFeedback = useActionFeedback();

  // Experiences state
  const [experiences, setExperiences] =
    useState<ExperienceRecord[]>(initialExperiences);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<ExperienceDraft>(emptyDraft);
  const [expError, setExpError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteExp, setConfirmDeleteExp] =
    useState<ExperienceRecord | null>(null);
  const [isSavingExp, startSavingExp] = useTransition();
  const expSaveFeedback = useActionFeedback();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function showToast(message: string) {
    setToast(message);
  }

  function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);

    const parsedYear = graduationYear.trim()
      ? Number.parseInt(graduationYear.trim(), 10)
      : null;

    if (graduationYear.trim() && Number.isNaN(parsedYear)) {
      setProfileError("Graduation year must be a valid 4-digit year.");
      profileSaveFeedback.setError();
      return;
    }

    profileSaveFeedback.setLoading();
    startSavingProfile(async () => {
      const result = await updateProfileAction({
        fullName,
        careerStage,
        university,
        degree,
        graduationYear: parsedYear,
        location,
        targetRoles,
        skills,
        bio,
      });

      if (!result.ok) {
        setProfileError(result.error);
        profileSaveFeedback.setError();
        return;
      }

      profileSaveFeedback.setSuccess();
      showToast("Profile saved");
    });
  }

  function openNewExperience() {
    setExpError(null);
    setDraft(emptyDraft());
    setEditorOpen(true);
  }

  function openEditExperience(item: ExperienceRecord) {
    setExpError(null);
    setDraft({
      id: item.id,
      type: item.type,
      title: item.title,
      organization: item.organization,
      startDate: item.start_date,
      endDate: item.end_date,
      bullets: item.bullets.length > 0 ? item.bullets : [""],
      skillsUsed: item.skills_used,
    });
    setEditorOpen(true);
  }

  function handleSaveExperience(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setExpError(null);

    const payload = {
      type: draft.type,
      title: draft.title,
      organization: draft.organization,
      startDate: draft.startDate,
      endDate: draft.endDate,
      bullets: draft.bullets.map((b) => b.trim()).filter(Boolean),
      skillsUsed: draft.skillsUsed,
    };

    expSaveFeedback.setLoading();
    startSavingExp(async () => {
      const result = draft.id
        ? await updateExperienceAction(draft.id, payload)
        : await addExperienceAction(payload);

      if (!result.ok) {
        setExpError(result.error);
        expSaveFeedback.setError();
        return;
      }

      if (draft.id) {
        setExperiences((prev) =>
          prev.map((item) => (item.id === draft.id ? result.experience : item))
        );
        showToast("Experience updated");
      } else {
        setExperiences((prev) => [result.experience, ...prev]);
        showToast("Experience added");
      }

      expSaveFeedback.setSuccess(500);
      window.setTimeout(() => {
        setEditorOpen(false);
      }, 450);
    });
  }

  async function handleDeleteExperience(id: string) {
    setDeletingId(id);
    const result = await deleteExperienceAction(id);
    setDeletingId(null);

    if (!result.ok) {
      setProfileError(result.error);
      return;
    }

    setExperiences((prev) => prev.filter((item) => item.id !== id));
    setConfirmDeleteExp(null);
    showToast("Experience removed");
  }

  function updateBullet(index: number, value: string) {
    setDraft((prev) => ({
      ...prev,
      bullets: prev.bullets.map((item, idx) => (idx === index ? value : item)),
    }));
  }

  function addBulletRow() {
    if (draft.bullets.length >= 8) return;
    setDraft((prev) => ({ ...prev, bullets: [...prev.bullets, ""] }));
  }

  function removeBulletRow(index: number) {
    setDraft((prev) => {
      const next = prev.bullets.filter((_, idx) => idx !== index);
      return { ...prev, bullets: next.length > 0 ? next : [""] };
    });
  }

  return (
    <div className="space-y-6">
      {/* Floating saved toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.14 }
                : { type: "spring", bounce: 0, duration: 0.28 }
            }
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)]"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <CheckCircle className="h-4 w-4 text-[#4cd07d]" strokeWidth={2.2} />
            <span>{toast}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Profile Picture Upload (Supabase Storage) */}
      <AvatarUploadCard
        initialAvatarUrl={initialProfile.avatar_url}
        fullName={fullName}
        userEmail={userEmail}
        onSuccessToast={showToast}
      />

      {/* Profile Form Card */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-[22px] bg-[var(--surface-cream)] p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
              Student profile
            </h2>
            {userEmail ? (
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Signed in as {userEmail}
              </p>
            ) : null}
          </div>

          <ActionButton
            type="submit"
            status={profileSaveFeedback.status}
            loading={isSavingProfile}
            idleIcon={<FloppyDisk className="h-4 w-4 shrink-0" strokeWidth={2} />}
            loadingLabel="Saving…"
            successLabel="Saved"
            errorLabel="Failed"
            emphasis="strong"
            className="h-10 self-start rounded-[12px] bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] hover:opacity-90 disabled:opacity-60 sm:self-auto"
          >
            Save changes
          </ActionButton>
        </div>

        {profileError ? (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-3 text-xs font-medium text-[#be123c]"
          >
            <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{profileError}</span>
          </div>
        ) : null}

        <div className="space-y-8">
          {/* Section 1: Basics */}
          <section id="basics" className="scroll-mt-24 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <User className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2} />
              <h2>Basics &amp; Target Roles</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Metro Manila, Philippines"
                  className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Career stage
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {CAREER_STAGE_OPTIONS.map((option) => {
                  const selected = careerStage === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setCareerStage(option.id)}
                      aria-pressed={selected}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <TagInput
              id="profile-roles"
              label="Target roles"
              placeholder="e.g. Junior Software Engineer"
              values={targetRoles}
              onChange={setTargetRoles}
              maxItems={10}
              suggestions={ROLE_SUGGESTIONS}
            />
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* Section 2: Education */}
          <section id="education" className="scroll-mt-24 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <GraduationCap
                className="h-4 w-4 text-[var(--accent-primary)]"
                strokeWidth={2}
              />
              <h2>Education</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="profile-university"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  School or university
                </label>
                <input
                  id="profile-university"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="De La Salle University"
                  className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-grad-year"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Graduation year
                </label>
                <input
                  id="profile-grad-year"
                  type="number"
                  min={1990}
                  max={2040}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="2026"
                  className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-degree"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Degree / program
              </label>
              <input
                id="profile-degree"
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="BS Information Systems"
                className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
            </div>
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* Section 3: Skills & Bio */}
          <section id="skills" className="scroll-mt-24 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <Spark className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2} />
              <h2>Skills &amp; Summary</h2>
            </div>

            <TagInput
              id="profile-skills"
              label="Skills"
              hint="Only add skills you can back up in interviews or projects."
              placeholder="e.g. React"
              values={skills}
              onChange={setSkills}
              maxItems={30}
              suggestions={SKILL_SUGGESTIONS}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="profile-bio"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Short bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={600}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a 2–3 sentence overview of your focus areas and projects."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
            </div>
          </section>
        </div>
      </form>

      {/* Experiences Section Card */}
      <section
        id="experiences"
        className="scroll-mt-24 rounded-[22px] bg-[var(--surface-cream)] p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <Suitcase
                className="h-4 w-4 text-[var(--ink-primary)]"
                strokeWidth={2}
              />
              <h2>Projects, Internships &amp; Orgs</h2>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              Document your real projects, internships, work, and campus leadership.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewExperience}
            className="inline-flex h-10 items-center justify-center gap-1.5 self-start rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 sm:self-auto"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            <span>Add experience</span>
          </button>
        </div>

        {experiences.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] px-5 py-10 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              No experiences added yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--ink-secondary)]">
              Add a capstone project, internship, part-time role, or student org
              position. These become the building blocks for your resume.
            </p>
            <button
              type="button"
              onClick={openNewExperience}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-[12px] bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Add your first experience</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {experiences.map((exp) => (
              <div
                key={exp.id}
                className="rounded-[18px] bg-[var(--surface-elevated)] p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)]">
                        {EXPERIENCE_TYPE_LABELS[exp.type]}
                      </span>
                      {exp.start_date || exp.end_date ? (
                        <span className="text-xs text-[var(--ink-muted)]">
                          {[exp.start_date, exp.end_date || "Present"]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                      {exp.title}
                    </h3>
                    {exp.organization ? (
                      <p className="text-xs font-medium text-[var(--ink-secondary)]">
                        {exp.organization}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditExperience(exp)}
                      aria-label={`Edit ${exp.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
                    >
                      <EditPencil className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === exp.id}
                      onClick={() => setConfirmDeleteExp(exp)}
                      aria-label={`Delete ${exp.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[#fff1f2] hover:text-[#be123c] disabled:opacity-50"
                    >
                      <Trash className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                  </div>
                </div>

                {exp.bullets.length > 0 ? (
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {exp.bullets.map((bullet, idx) => (
                      <li key={`${exp.id}-b-${idx}`}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}

                {exp.skills_used.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {exp.skills_used.map((skill) => (
                      <span
                        key={`${exp.id}-s-${skill}`}
                        className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Experience Add/Edit Modal */}
      <AnimatePresence>
        {editorOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="exp-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setEditorOpen(false)}
              className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.14 }
                  : { type: "spring", bounce: 0, duration: 0.3 }
              }
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-7"
              style={{ boxShadow: "var(--shadow-modal)" }}
            >
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close experience dialog"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
              >
                <Xmark className="h-4 w-4" strokeWidth={2} />
              </button>

              <form onSubmit={handleSaveExperience} className="space-y-4">
                <div className="pr-8">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                    {draft.id ? "Edit Experience" : "Add Experience"}
                  </p>
                  <h2
                    id="exp-modal-title"
                    className="text-xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
                  >
                    {draft.id ? "Update details" : "Add a project, internship, or role"}
                  </h2>
                </div>

                {expError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-medium text-[#be123c]"
                  >
                    <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                    <span>{expError}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
                    Type
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {EXPERIENCE_TYPE_OPTIONS.map((option) => {
                      const active = draft.type === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, type: option.id }))
                          }
                          aria-pressed={active}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)]"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="exp-title"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Title / Role
                    </label>
                    <input
                      id="exp-title"
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="Frontend Developer Intern"
                      className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="exp-org"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Organization / Context
                    </label>
                    <input
                      id="exp-org"
                      type="text"
                      value={draft.organization}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          organization: e.target.value,
                        }))
                      }
                      placeholder="Acme PH / Capstone Project"
                      className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="exp-start"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Start date
                    </label>
                    <input
                      id="exp-start"
                      type="text"
                      value={draft.startDate}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      placeholder="Jun 2025"
                      className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="exp-end"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      End date
                    </label>
                    <input
                      id="exp-end"
                      type="text"
                      value={draft.endDate}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, endDate: e.target.value }))
                      }
                      placeholder="Present"
                      className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Key achievements / bullet points
                    </span>
                    {draft.bullets.length < 8 ? (
                      <button
                        type="button"
                        onClick={addBulletRow}
                        className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        + Add bullet
                      </button>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    {draft.bullets.map((bullet, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={bullet}
                          onChange={(e) => updateBullet(idx, e.target.value)}
                          placeholder="Built a responsive dashboard using Next.js and Supabase..."
                          className="h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                        />
                        {draft.bullets.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeBulletRow(idx)}
                            aria-label="Remove bullet"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-cream)] hover:text-[#be123c]"
                          >
                            <Xmark className="h-4 w-4" strokeWidth={2} />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>

                <TagInput
                  id="exp-skills"
                  label="Skills used"
                  placeholder="e.g. TypeScript"
                  values={draft.skillsUsed}
                  onChange={(next) =>
                    setDraft((prev) => ({ ...prev, skillsUsed: next }))
                  }
                  maxItems={15}
                />

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    data-cuelume-close=""
                    onClick={() => setEditorOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-cream)]"
                  >
                    Cancel
                  </button>
                  <ActionButton
                    type="submit"
                    status={expSaveFeedback.status}
                    loading={isSavingExp}
                    idleIcon={
                      draft.id ? (
                        <FloppyDisk className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
                      ) : (
                        <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                      )
                    }
                    loadingLabel="Saving…"
                    successLabel={draft.id ? "Saved" : "Added"}
                    errorLabel="Failed"
                    className="h-10 rounded-full bg-[var(--accent-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                  >
                    {draft.id ? "Save experience" : "Add experience"}
                  </ActionButton>
                </div>
              </form>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <ConfirmDeleteModal
        open={confirmDeleteExp !== null}
        title="Delete experience entry?"
        description={
          confirmDeleteExp ? (
            <>
              This will permanently remove{" "}
              <strong className="text-[var(--ink-primary)]">
                {confirmDeleteExp.title}
              </strong>
              {confirmDeleteExp.organization
                ? ` at ${confirmDeleteExp.organization}`
                : ""}{" "}
              from your profile. This action cannot be undone.
            </>
          ) : null
        }
        isBusy={
          confirmDeleteExp !== null && deletingId === confirmDeleteExp.id
        }
        onCancel={() => setConfirmDeleteExp(null)}
        onConfirm={() => {
          if (confirmDeleteExp) {
            void handleDeleteExperience(confirmDeleteExp.id);
          }
        }}
      />
    </div>
  );
}
