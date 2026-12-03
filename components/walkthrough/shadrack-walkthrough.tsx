"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Xmark } from "iconoir-react";
import { TextOutAnim } from "@/components/walkthrough/text-out-anim";

interface WalkthroughStep {
  id: string;
  targetSelector: string | null;
  targetLabel?: string;
  message: string;
  ctaLabel?: string;
}

const WALKTHROUGH_STEPS: ReadonlyArray<WalkthroughStep> = [
  {
    id: "welcome",
    targetSelector: null,
    message:
      "Hello! I'm Shadrack 👋 I'm gonna guide you through workslop so you can land your first internship or job!",
    ctaLabel: "Let's go",
  },
  {
    id: "jobs",
    targetSelector: '[data-tour="nav-jobs"]',
    targetLabel: "Find jobs",
    message:
      "First up — click Find jobs anytime to browse PH internships and fresh-grad roles ranked transparently by your real skills.",
    ctaLabel: "Next",
  },
  {
    id: "applications",
    targetSelector: '[data-tour="nav-applications"]',
    targetLabel: "Applications",
    message:
      "Here's Applications — your interactive drag-and-drop Kanban board to move roles from Saved all the way to Offer.",
    ctaLabel: "Next",
  },
  {
    id: "studio",
    targetSelector: '[data-tour="nav-studio"]',
    targetLabel: "AI resume",
    message:
      "Over here is AI resume! Upload your PDF CV to auto-fill your details, or tailor your resume truthfully with Gemini.",
    ctaLabel: "Next",
  },
  {
    id: "profile",
    targetSelector: '[data-tour="nav-profile"]',
    targetLabel: "Your profile",
    message:
      "Ready to start? Let's fill up your profile so we can unlock your 3D Career Pass and accurate job matches!",
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ShadrackWalkthroughProps {
  onboardingCompleted: boolean;
}

const TOUR_SEEN_KEY = "workslop_tour_seen";
const SHOW_TOUR_KEY = "workslop_show_tour";

const BUBBLE_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.42,
};

export function ShadrackWalkthrough({
  onboardingCompleted,
}: ShadrackWalkthroughProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  // Decide whether to launch the walkthrough on mount
  useEffect(() => {
    const tourParam = searchParams.get("tour") === "1";
    let showFlag = false;
    let seenBefore = false;

    try {
      showFlag = window.localStorage.getItem(SHOW_TOUR_KEY) === "1";
      seenBefore = window.localStorage.getItem(TOUR_SEEN_KEY) === "1";
      if (showFlag) {
        window.localStorage.removeItem(SHOW_TOUR_KEY);
      }
    } catch {
      // Ignore storage access errors
    }

    if (tourParam || showFlag || (!onboardingCompleted && !seenBefore)) {
      const frame = requestAnimationFrame(() => {
        setStepIndex(0);
        setOpen(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [onboardingCompleted, searchParams]);

  const currentStep = WALKTHROUGH_STEPS[stepIndex] ?? WALKTHROUGH_STEPS[0];
  const isLastStep = stepIndex === WALKTHROUGH_STEPS.length - 1;

  // Measure the active highlighted target element cleanly
  const measureTarget = useCallback(() => {
    if (typeof window === "undefined") return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });

    if (!open || !currentStep.targetSelector) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(
      currentStep.targetSelector
    ) as HTMLElement | null;

    if (!el) {
      setTargetRect(null);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setTargetRect(null);
      return;
    }

    const pad = 8;
    setTargetRect({
      top: rect.top - pad,
      left: rect.left - pad,
      width: rect.width + pad * 2,
      height: rect.height + pad * 2,
    });
  }, [open, currentStep.targetSelector]);

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(measureTarget);
    if (!open) return () => cancelAnimationFrame(frame);

    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget);
    };
  }, [open, measureTarget]);

  const markTourSeen = useCallback(() => {
    try {
      window.localStorage.setItem(TOUR_SEEN_KEY, "1");
      window.localStorage.removeItem(SHOW_TOUR_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const handleClose = useCallback(() => {
    markTourSeen();
    setOpen(false);
    if (searchParams.get("tour") === "1") {
      router.replace("/app");
    }
  }, [markTourSeen, router, searchParams]);

  const goToStep = useCallback(
    (nextIndex: number) => {
      if (prefersReducedMotion) {
        setStepIndex(nextIndex);
        return;
      }
      setIsTyping(true);
      window.setTimeout(() => {
        setStepIndex(nextIndex);
        setIsTyping(false);
      }, 260);
    },
    [prefersReducedMotion]
  );

  const handleNext = useCallback(() => {
    if (isLastStep) {
      markTourSeen();
      setOpen(false);
      router.push(onboardingCompleted ? "/app/settings" : "/app/onboarding");
      return;
    }
    goToStep(stepIndex + 1);
  }, [isLastStep, markTourSeen, onboardingCompleted, router, goToStep, stepIndex]);

  const handleBack = useCallback(() => {
    if (stepIndex > 0) {
      goToStep(stepIndex - 1);
    }
  }, [stepIndex, goToStep]);

  // Keyboard shortcuts (Escape to skip, ArrowRight/Enter to advance)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      } else if (event.key === "ArrowRight") {
        handleNext();
      } else if (event.key === "ArrowLeft" && stepIndex > 0) {
        handleBack();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose, handleNext, handleBack, stepIndex]);

  // Compute smart chat card position near the spotlight target (or centered on welcome/mobile)
  const cardWidth = Math.min(390, viewport.width - 32);
  let cardStyle: React.CSSProperties;

  if (targetRect && viewport.width >= 1024) {
    const preferredLeft = targetRect.left + targetRect.width + 24;
    const left = Math.min(preferredLeft, viewport.width - cardWidth - 24);
    const preferredTop = targetRect.top - 24;
    const top = Math.max(
      24,
      Math.min(preferredTop, viewport.height - 290)
    );
    cardStyle = {
      position: "fixed",
      left,
      top,
      width: cardWidth,
    };
  } else {
    cardStyle = {
      position: "fixed",
      left: "50%",
      bottom: 28,
      transform: "translateX(-50%)",
      width: cardWidth,
    };
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="no-print fixed inset-0 z-[70]"
          role="dialog"
          aria-modal="true"
          aria-label="Shadrack guided walkthrough"
        >
          {/* Dimmed Scrim with Dynamic Spotlight Cutout */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="fixed inset-0"
          >
            <svg
              className="h-full w-full"
              viewBox={`0 0 ${viewport.width} ${viewport.height}`}
              preserveAspectRatio="none"
            >
              <defs>
                <mask id="shadrack-tour-spotlight-mask">
                  <rect
                    x="0"
                    y="0"
                    width={viewport.width}
                    height={viewport.height}
                    fill="white"
                  />
                  {targetRect ? (
                    <rect
                      x={targetRect.left}
                      y={targetRect.top}
                      width={targetRect.width}
                      height={targetRect.height}
                      rx="22"
                      fill="black"
                    />
                  ) : null}
                </mask>
              </defs>
              <rect
                x="0"
                y="0"
                width={viewport.width}
                height={viewport.height}
                fill="rgba(10, 10, 12, 0.56)"
                mask="url(#shadrack-tour-spotlight-mask)"
              />
            </svg>
          </motion.div>

          {/* Clickable Apple-Blue Spotlight Ring around the Highlighted UI Target */}
          {targetRect ? (
            <motion.button
              type="button"
              onClick={handleNext}
              aria-label={`Continue walkthrough from ${currentStep.targetLabel ?? "highlighted item"}`}
              initial={false}
              animate={{
                top: targetRect.top,
                left: targetRect.left,
                width: targetRect.width,
                height: targetRect.height,
              }}
              transition={BUBBLE_SPRING}
              className="fixed z-[72] cursor-pointer rounded-[22px] border-2 border-[#007AFF] bg-transparent shadow-[0_0_0_4px_rgba(0,122,255,0.22)] focus:outline-none"
            >
              <span className="absolute -right-2 -top-2 flex h-5 w-5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#007AFF] opacity-65" />
                <span className="relative inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#007AFF] text-[10px] font-bold text-white shadow-sm">
                  {stepIndex + 1}
                </span>
              </span>
            </motion.button>
          ) : null}

          {/* Floating Apple / iMessage Guide Card */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 14 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            transition={BUBBLE_SPRING}
            style={{
              ...cardStyle,
              boxShadow: "0 20px 50px -12px rgba(0, 0, 0, 0.28)",
            }}
            className="z-[75] rounded-[26px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5"
          >
            {/* Header: Circular Shadrack Avatar + Name + Close */}
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11 shrink-0">
                  <Image
                    src="/avatar.jpg"
                    alt="Shadrack"
                    width={44}
                    height={44}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-[#007AFF]/25"
                    priority
                  />
                  <span
                    className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[var(--surface-elevated)] bg-[#34c759]"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold tracking-[-0.015em] text-[var(--ink-primary)]">
                      Shadrack
                    </p>
                    <span className="rounded-full bg-[#007AFF]/12 px-2 py-0.5 text-[10px] font-semibold text-[#007AFF]">
                      Guide
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    workslop walkthrough · Step {stepIndex + 1} of{" "}
                    {WALKTHROUGH_STEPS.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Skip walkthrough"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
              >
                <Xmark className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            {/* Apple iMessage Blue Chat Bubble */}
            <div className="relative pl-1">
              <div className="relative rounded-[20px] rounded-bl-[6px] bg-gradient-to-b from-[#1a8cff] to-[#007AFF] px-4 py-3.5 text-white shadow-sm">
                {isTyping ? (
                  <div
                    className="flex h-6 items-center gap-1.5 px-1"
                    aria-label="Shadrack is typing"
                  >
                    <span className="h-2 w-2 animate-bounce rounded-full bg-white/85 [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-white/85 [animation-delay:140ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-white/85 [animation-delay:280ms]" />
                  </div>
                ) : (
                  <TextOutAnim
                    text={currentStep.message}
                    stepKey={currentStep.id}
                    blurPx={7}
                    staggerSec={0.024}
                    className="text-[14px] font-medium leading-relaxed text-white"
                  />
                )}

                {/* Authentic iOS Message Tail */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 16"
                  className="pointer-events-none absolute -left-[6px] bottom-0 h-4 w-3 fill-[#007AFF]"
                >
                  <path d="M12 0C12 9 7 14 0 16C5 16 10 15 12 12V0Z" />
                </svg>
              </div>
              <p className="mt-1.5 pl-1 text-[10px] font-medium text-[var(--ink-muted)]">
                Delivered · Just now
              </p>
            </div>

            {/* Footer Controls: Progress Dots + Back / Next CTA */}
            <div className="mt-4 flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                {WALKTHROUGH_STEPS.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === stepIndex
                        ? "w-5 bg-[#007AFF]"
                        : idx < stepIndex
                          ? "w-1.5 bg-[#007AFF]/50"
                          : "w-1.5 bg-[var(--border-strong)]"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {stepIndex > 0 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label="Previous step"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
                  >
                    Skip
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#007AFF] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <span>
                    {isLastStep
                      ? onboardingCompleted
                        ? "Open profile settings"
                        : "Fill up my profile"
                      : (currentStep.ctaLabel ?? "Next")}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
