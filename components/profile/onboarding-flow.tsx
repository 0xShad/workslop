"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  GraduationCap,
  Spark,
  User,
  WarningCircle,
} from "iconoir-react";
import { TagInput } from "@/components/profile/tag-input";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { completeOnboardingAction } from "@/lib/profile/actions";
import {
  CAREER_STAGE_OPTIONS,
  type CareerStageValue,
  type ProfileRecord,
} from "@/lib/profile/schemas";

interface OnboardingFlowProps {
  profile: ProfileRecord;
  variant?: "page" | "modal";
  onClose?: () => void;
}

const STEPS = [
  { id: 0, label: "Basics", icon: User },
  { id: 1, label: "Education", icon: GraduationCap },
  { id: 2, label: "Skills", icon: Spark },
] as const;

const ROLE_SUGGESTIONS = [
  "Software Engineer Intern",
  "Frontend Developer",
  "Full-Stack Developer",
  "Data Analyst",
  "UI/UX Designer",
  "Product Management Intern",
] as const;

const SKILL_SUGGESTIONS = [
  "TypeScript",
  "React",
  "Next.js",
  "Python",
  "SQL",
  "Figma",
  "Tailwind CSS",
  "Git",
] as const;

export function OnboardingFlow({
  profile,
  variant = "page",
  onClose,
}: OnboardingFlowProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [careerStage, setCareerStage] = useState<CareerStageValue>(
    profile.career_stage ?? "student_intern"
  );
  const [location, setLocation] = useState(profile.location || "");
  const [targetRoles, setTargetRoles] = useState<string[]>(
    profile.target_roles ?? []
  );
  const [university, setUniversity] = useState(profile.university || "");
  const [degree, setDegree] = useState(profile.degree || "");
  const [graduationYear, setGraduationYear] = useState(
    profile.graduation_year ? String(profile.graduation_year) : ""
  );
  const [skills, setSkills] = useState<string[]>(profile.skills ?? []);
  const [bio, setBio] = useState(profile.bio || "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const finishFeedback = useActionFeedback();

  function handleNext() {
    setError(null);
    if (step === 0 && !fullName.trim()) {
      setError("Please enter your full name before continuing.");
      return;
    }
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  }

  function handleFinish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsedYear = graduationYear.trim()
      ? Number.parseInt(graduationYear.trim(), 10)
      : null;

    if (graduationYear.trim() && Number.isNaN(parsedYear)) {
      setError("Graduation year must be a valid 4-digit year (e.g., 2026).");
      finishFeedback.setError();
      return;
    }

    finishFeedback.setLoading();
    startTransition(async () => {
      const result = await completeOnboardingAction({
        fullName,
        careerStage,
        location,
        targetRoles,
        university,
        degree,
        graduationYear: parsedYear,
        skills,
        bio,
      });

      if (!result.ok) {
        setError(result.error);
        finishFeedback.setError();
        return;
      }

      finishFeedback.setSuccess(500);
      window.setTimeout(() => {
        if (variant === "modal" && onClose) {
          onClose();
          router.refresh();
          return;
        }
        router.push("/app");
        router.refresh();
      }, 450);
    });
  }

  return (
    <div
      className={
        variant === "modal"
          ? "w-full"
          : "min-h-screen bg-[var(--surface-cream)] px-4 py-8 sm:px-6 sm:py-12"
      }
    >
      <div className={variant === "modal" ? "w-full" : "mx-auto max-w-xl"}>
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/app"
            onClick={() => {
              if (variant === "modal") onClose?.();
            }}
            className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
          >
            <Image
              src="/workslop_newlogo.png"
              alt="workslop logo"
              width={26}
              height={26}
              className="h-[26px] w-[26px] rounded-[7px] object-contain"
            />
            <span>workslop</span>
          </Link>

          {variant === "modal" && onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              Skip for now
            </button>
          ) : (
            <Link
              href="/app"
              className="text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              Skip for now
            </Link>
          )}
        </div>

        {/* Stepper pill bar */}
        <div className="mb-5 flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-1.5">
          {STEPS.map((item) => {
            const Icon = item.icon;
            const active = step === item.id;
            const completed = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-cuelume-select=""
                onClick={() => {
                  setError(null);
                  setStep(item.id);
                }}
                className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "text-[var(--accent-ink)]"
                    : completed
                      ? "text-[var(--ink-primary)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="onboarding-step-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.14 }
                        : { type: "spring", bounce: 0, duration: 0.3 }
                    }
                    className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                  />
                ) : null}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {completed ? (
                    <CheckCircle
                      className="h-3.5 w-3.5 text-[var(--status-positive)]"
                      strokeWidth={2.2}
                    />
                  ) : (
                    <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                  )}
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleFinish}
          className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 sm:p-8"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          {error ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-3 text-xs font-medium text-[#be123c]"
            >
              <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{error}</span>
            </div>
          ) : null}

          <AnimatePresence mode="wait" initial={false}>
            {step === 0 ? (
              <motion.div
                key="step-0"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.14 }
                    : { type: "spring", bounce: 0, duration: 0.28 }
                }
                className="space-y-5"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                    Step 1 of 3
                  </p>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Tell us about yourself
                  </h1>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    Your real background powers truthful resume tailoring and job matching.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ob-name"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Full name
                  </label>
                  <input
                    id="ob-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
                    Current stage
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
                              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ob-location"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Location
                  </label>
                  <input
                    id="ob-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Metro Manila, Philippines (or Remote)"
                    className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>

                <TagInput
                  id="ob-roles"
                  label="Target roles"
                  hint="Press Enter or comma to add roles you're aiming for."
                  placeholder="e.g. Frontend Developer Intern"
                  values={targetRoles}
                  onChange={setTargetRoles}
                  maxItems={10}
                  suggestions={ROLE_SUGGESTIONS}
                />
              </motion.div>
            ) : null}

            {step === 1 ? (
              <motion.div
                key="step-1"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.14 }
                    : { type: "spring", bounce: 0, duration: 0.28 }
                }
                className="space-y-5"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                    Step 2 of 3
                  </p>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Your education
                  </h1>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    Helps match internships, fresh-grad programs, and campus roles.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ob-university"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    School or university
                  </label>
                  <input
                    id="ob-university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="e.g. University of the Philippines Diliman"
                    className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ob-degree"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Degree / program
                  </label>
                  <input
                    id="ob-degree"
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="e.g. BS Computer Science"
                    className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ob-grad-year"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Expected or actual graduation year
                  </label>
                  <input
                    id="ob-grad-year"
                    type="number"
                    min={1990}
                    max={2040}
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="2026"
                    className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>
              </motion.div>
            ) : null}

            {step === 2 ? (
              <motion.div
                key="step-2"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.14 }
                    : { type: "spring", bounce: 0, duration: 0.28 }
                }
                className="space-y-5"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                    Step 3 of 3
                  </p>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Skills &amp; short bio
                  </h1>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    Add only skills you genuinely have—workslop never fabricates credentials.
                  </p>
                </div>

                <TagInput
                  id="ob-skills"
                  label="Your skills"
                  hint="Include programming languages, tools, frameworks, or domain skills."
                  placeholder="e.g. TypeScript"
                  values={skills}
                  onChange={setSkills}
                  maxItems={30}
                  suggestions={SKILL_SUGGESTIONS}
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="ob-bio"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Short summary{" "}
                    <span className="font-normal text-[var(--ink-muted)]">
                      (optional)
                    </span>
                  </label>
                  <textarea
                    id="ob-bio"
                    rows={3}
                    maxLength={600}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="CS senior focused on accessible web apps and product engineering..."
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] p-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((prev) => Math.max(prev - 1, 0));
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            ) : (
              <ActionButton
                type="submit"
                status={finishFeedback.status}
                loading={isPending}
                idleIcon={<CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2} />}
                loadingLabel="Saving profile…"
                successLabel="All set!"
                errorLabel="Failed"
                emphasis="strong"
                className="h-10 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                Finish setup
              </ActionButton>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
