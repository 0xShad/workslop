"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Xmark } from "iconoir-react";
import { OnboardingFlow } from "@/components/profile/onboarding-flow";
import type { ProfileRecord } from "@/lib/profile/schemas";
import { TextOutAnim } from "@/components/walkthrough/text-out-anim";
import {
  SHOW_TOUR_KEY,
  TOUR_QUERY_PARAM,
  TOUR_SEEN_KEY,
  buildUrlWithoutTourParam,
  resolveWalkthroughLaunch,
} from "@/lib/walkthrough/state";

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
  profile?: ProfileRecord;
}

const BUBBLE_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.44,
};

export function ShadrackWalkthrough({
  onboardingCompleted,
  profile,
}: ShadrackWalkthroughProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });
  const hasHandledLaunchRef = useRef(false);

  useEffect(() => {
    const tourParam = searchParams.get(TOUR_QUERY_PARAM);
    let showFlag = false;
    let seenBefore = false;

    try {
      showFlag = window.localStorage.getItem(SHOW_TOUR_KEY) === "1";
      seenBefore = window.localStorage.getItem(TOUR_SEEN_KEY) === "1";
    } catch {
      // Ignore storage access errors
    }

    const decision = resolveWalkthroughLaunch({
      tourParam,
      showFlag,
      seenBefore,
      onboardingCompleted,
      hasHandledLaunch: hasHandledLaunchRef.current,
    });

    if (decision.shouldClearShowFlag) {
      try {
        window.localStorage.removeItem(SHOW_TOUR_KEY);
      } catch {
        // Ignore storage access errors
      }
    }

    if (decision.shouldStripTourParam) {
      router.replace(buildUrlWithoutTourParam(pathname, searchParams), {
        scroll: false,
      });
    }

    if (decision.shouldOpen) {
      hasHandledLaunchRef.current = true;
      const frame = requestAnimationFrame(() => {
        setStepIndex(0);
        setOpen(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [onboardingCompleted, pathname, router, searchParams]);

  const currentStep = WALKTHROUGH_STEPS[stepIndex] ?? WALKTHROUGH_STEPS[0];
  const isLastStep = stepIndex === WALKTHROUGH_STEPS.length - 1;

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

  const stripTourParamIfPresent = useCallback(() => {
    if (searchParams.has(TOUR_QUERY_PARAM)) {
      router.replace(buildUrlWithoutTourParam(pathname, searchParams), {
        scroll: false,
      });
    }
  }, [pathname, router, searchParams]);

  const handleClose = useCallback(() => {
    hasHandledLaunchRef.current = true;
    markTourSeen();
    setOpen(false);
    stripTourParamIfPresent();
    if (!onboardingCompleted && profile) {
      setOnboardingModalOpen(true);
    }
  }, [markTourSeen, onboardingCompleted, profile, stripTourParamIfPresent]);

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
      }, 240);
    },
    [prefersReducedMotion]
  );

  const handleNext = useCallback(() => {
    if (isLastStep) {
      hasHandledLaunchRef.current = true;
      markTourSeen();
      setOpen(false);
      if (onboardingCompleted) {
        router.push("/app/settings");
      } else {
        stripTourParamIfPresent();
        if (profile) {
          setOnboardingModalOpen(true);
        }
      }
      return;
    }
    goToStep(stepIndex + 1);
  }, [
    isLastStep,
    markTourSeen,
    onboardingCompleted,
    profile,
    router,
    stripTourParamIfPresent,
    goToStep,
    stepIndex,
  ]);

  const handleBack = useCallback(() => {
    if (stepIndex > 0) {
      goToStep(stepIndex - 1);
    }
  }, [stepIndex, goToStep]);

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

  useEffect(() => {
    if (!onboardingModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOnboardingModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onboardingModalOpen]);

  // Cutout polygon for frosted blur backdrop so the highlighted sidebar target stays sharp
  const backdropClipPath = targetRect
    ? `polygon(evenodd, 0px 0px, 100% 0px, 100% 100%, 0px 100%, 0px 0px, ${targetRect.left}px ${targetRect.top}px, ${targetRect.left}px ${targetRect.top + targetRect.height}px, ${targetRect.left + targetRect.width}px ${targetRect.top + targetRect.height}px, ${targetRect.left + targetRect.width}px ${targetRect.top}px, ${targetRect.left}px ${targetRect.top}px)`
    : undefined;

  // Step 1 (Welcome): dead-center; Steps 2–5: float beside the highlighted target on desktop, centered on mobile
  const bubbleWidth = Math.min(390, viewport.width - 32);
  let floatingStyle: React.CSSProperties;

  if (targetRect && viewport.width >= 1024) {
    const preferredLeft = targetRect.left + targetRect.width + 26;
    const left = Math.min(preferredLeft, viewport.width - bubbleWidth - 24);
    const preferredTop = targetRect.top - 22;
    const top = Math.max(
      28,
      Math.min(preferredTop, viewport.height - 230)
    );
    floatingStyle = {
      position: "fixed",
      left,
      top,
      width: bubbleWidth,
    };
  } else {
    floatingStyle = {
      position: "fixed",
      left: "50%",
      top: "50%",
      transform: "translate(-50%, -50%)",
      width: bubbleWidth,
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
          {/* Frosted Blur Backdrop with Sharp Cutout around Highlighted Target */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ clipPath: backdropClipPath }}
            className="fixed inset-0 bg-black/45 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Top-right quiet close button */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Skip walkthrough"
            className="fixed right-5 top-5 z-[76] inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
          >
            <span>Skip</span>
            <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>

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
              className="fixed z-[72] cursor-pointer rounded-[22px] border-2 border-[#007AFF] bg-transparent shadow-[0_0_0_5px_rgba(0,122,255,0.24)] focus:outline-none"
            >
              <span className="absolute -right-2 -top-2 flex h-5 w-5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#007AFF] opacity-65" />
                <span className="relative inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#007AFF] text-[10px] font-bold text-white shadow-sm">
                  {stepIndex + 1}
                </span>
              </span>
            </motion.button>
          ) : null}

          {/* Seamless Floating Shadrack Avatar + Name + iMessage Bubble + Controls (No Outer Box) */}
          <motion.div
            key={targetRect ? "anchored" : "centered"}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94 }
            }
            transition={BUBBLE_SPRING}
            style={floatingStyle}
            className="z-[75] flex flex-col gap-3"
          >
            {/* Avatar + Name row floating cleanly */}
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 shrink-0">
                <Image
                  src="/avatar.jpg"
                  alt="Shadrack"
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-white/80 shadow-md"
                  priority
                />
                <span
                  className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-black/40 bg-[#34c759]"
                  aria-hidden="true"
                />
              </div>
              <div className="drop-shadow-sm">
                <p className="text-[15px] font-bold tracking-[-0.015em] text-white">
                  Shadrack
                </p>
                <p className="font-mono text-[11px] font-medium text-white/75">
                  {stepIndex + 1} / {WALKTHROUGH_STEPS.length}
                </p>
              </div>
            </div>

            {/* Pure Floating Apple iMessage Blue Bubble */}
            <div className="relative pl-1.5">
              <div className="relative rounded-[22px] rounded-bl-[6px] bg-gradient-to-b from-[#1a8cff] to-[#007AFF] px-5 py-4 text-white shadow-[0_18px_40px_-10px_rgba(0,122,255,0.48)]">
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
                    className="text-[15px] font-medium leading-relaxed text-white"
                  />
                )}

                {/* Authentic iOS Speech Tail */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 16"
                  className="pointer-events-none absolute -left-[6px] bottom-0 h-4 w-3 fill-[#007AFF]"
                >
                  <path d="M12 0C12 9 7 14 0 16C5 16 10 15 12 12V0Z" />
                </svg>
              </div>
            </div>

            {/* Seamless Floating Previous / Next Controls */}
            <div className="flex items-center justify-between gap-2 pl-1.5 pt-0.5">
              <div className="flex items-center gap-1.5">
                {WALKTHROUGH_STEPS.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === stepIndex
                        ? "w-5 bg-white"
                        : idx < stepIndex
                          ? "w-1.5 bg-white/60"
                          : "w-1.5 bg-white/25"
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
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Previous</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#0b0c0b] shadow-md transition-opacity hover:opacity-90"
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

      {onboardingModalOpen && profile ? (
        <div
          key="dashboard-onboarding-modal"
          className="fixed inset-0 z-[105] flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOnboardingModalOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Complete your student profile"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.97 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.16 }
                : { type: "spring", bounce: 0, duration: 0.34 }
            }
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[26px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-5 sm:p-6"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <OnboardingFlow
              profile={profile}
              variant="modal"
              onClose={() => setOnboardingModalOpen(false)}
            />
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
