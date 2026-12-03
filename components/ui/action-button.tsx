"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Refresh, WarningCircle } from "iconoir-react";
import { playCue } from "@/lib/sound/cuelume";
import { cn } from "@/lib/utils";

export type ActionButtonStatus = "idle" | "loading" | "success" | "error";

const STATE_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.24,
};

const ERROR_SHAKE_TRANSITION = {
  duration: 0.36,
  ease: "easeOut" as const,
};

export interface UseActionFeedbackOptions {
  successDurationMs?: number;
  errorDurationMs?: number;
}

export function useActionFeedback(options?: UseActionFeedbackOptions) {
  const successDurationMs = options?.successDurationMs ?? 1800;
  const errorDurationMs = options?.errorDurationMs ?? 2000;

  const [status, setStatus] = useState<ActionButtonStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setStatus("idle");
  }, [clearTimer]);

  const setLoading = useCallback(() => {
    clearTimer();
    setStatus("loading");
  }, [clearTimer]);

  const setSuccess = useCallback(
    (customDurationMs?: number) => {
      clearTimer();
      setStatus("success");
      const ms = customDurationMs ?? successDurationMs;
      if (ms > 0) {
        timerRef.current = setTimeout(() => {
          setStatus("idle");
          timerRef.current = null;
        }, ms);
      }
    },
    [clearTimer, successDurationMs]
  );

  const setError = useCallback(
    (customDurationMs?: number) => {
      clearTimer();
      setStatus("error");
      const ms = customDurationMs ?? errorDurationMs;
      if (ms > 0) {
        timerRef.current = setTimeout(() => {
          setStatus("idle");
          timerRef.current = null;
        }, ms);
      }
    },
    [clearTimer, errorDurationMs]
  );

  return {
    status,
    setStatus,
    setLoading,
    setSuccess,
    setError,
    reset,
  };
}

export interface ActionButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  status?: ActionButtonStatus;
  loading?: boolean;
  children?: ReactNode;
  idleIcon?: ReactNode;
  loadingIcon?: ReactNode;
  successIcon?: ReactNode;
  errorIcon?: ReactNode;
  loadingLabel?: ReactNode;
  successLabel?: ReactNode;
  errorLabel?: ReactNode;
  iconOnly?: boolean;
  playStatusSound?: boolean;
  playLoadingSound?: boolean;
  emphasis?: "subtle" | "normal" | "strong";
}

export function ActionButton({
  status,
  loading = false,
  children,
  idleIcon,
  loadingIcon,
  successIcon,
  errorIcon,
  loadingLabel,
  successLabel = "Saved",
  errorLabel = "Failed",
  iconOnly = false,
  playStatusSound = true,
  playLoadingSound = false,
  emphasis,
  className,
  disabled,
  type = "button",
  ...rest
}: ActionButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const effectiveStatus: ActionButtonStatus =
    status && status !== "idle" ? status : loading ? "loading" : "idle";

  const prevStatusRef = useRef<ActionButtonStatus>(effectiveStatus);

  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = effectiveStatus;
    if (prev === effectiveStatus) return;

    if (playStatusSound && effectiveStatus === "success") {
      playCue("success", emphasis ? { emphasis } : undefined);
    } else if (playStatusSound && effectiveStatus === "error") {
      playCue("error");
    } else if (playLoadingSound && effectiveStatus === "loading") {
      playCue("loading");
    }
  }, [effectiveStatus, playStatusSound, playLoadingSound, emphasis]);

  const resolvedLoadingIcon = loadingIcon ?? (
    <Refresh className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2.2} />
  );
  const resolvedSuccessIcon = successIcon ?? (
    <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
  );
  const resolvedErrorIcon = errorIcon ?? (
    <WarningCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
  );

  const activeIcon =
    effectiveStatus === "loading"
      ? resolvedLoadingIcon
      : effectiveStatus === "success"
        ? resolvedSuccessIcon
        : effectiveStatus === "error"
          ? resolvedErrorIcon
          : idleIcon;

  const activeLabel =
    effectiveStatus === "loading"
      ? (loadingLabel ?? children)
      : effectiveStatus === "success"
        ? successLabel
        : effectiveStatus === "error"
          ? errorLabel
          : children;

  const isDisabled = disabled || effectiveStatus === "loading";

  const stateClasses =
    effectiveStatus === "success"
      ? "!bg-[#34a45d] !text-white !border-[#34a45d] dark:!bg-[#22c55e] dark:!text-[#0b0c0b] dark:!border-[#22c55e]"
      : effectiveStatus === "error"
        ? "!bg-[#dc2626] !text-white !border-[#dc2626] dark:!bg-[#ef4444] dark:!text-white dark:!border-[#ef4444]"
        : "";

  const motionInitial = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 6, scale: 0.94 };
  const motionAnimate = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, scale: 1 };
  const motionExit = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: -6, scale: 0.94 };

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={effectiveStatus === "loading"}
      data-cuelume-tap=""
      data-cuelume-emphasis={emphasis}
      data-action-status={effectiveStatus}
      animate={
        effectiveStatus === "error" && !prefersReducedMotion
          ? { x: [0, -4, 4, -3, 2, 0] }
          : { x: 0 }
      }
      transition={
        effectiveStatus === "error" ? ERROR_SHAKE_TRANSITION : STATE_SPRING
      }
      className={cn(
        "relative inline-grid place-items-center overflow-hidden transition-colors duration-200 disabled:cursor-not-allowed",
        stateClasses,
        className
      )}
      {...(rest as Record<string, unknown>)}
    >
      {/* Stable-width sizers so label swaps never cause layout shift */}
      {!iconOnly && (
        <>
          <span
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap pointer-events-none select-none"
          >
            {idleIcon}
            {children}
          </span>
          {loadingLabel ? (
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap pointer-events-none select-none"
            >
              {resolvedLoadingIcon}
              {loadingLabel}
            </span>
          ) : null}
          {successLabel ? (
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap pointer-events-none select-none"
            >
              {resolvedSuccessIcon}
              {successLabel}
            </span>
          ) : null}
        </>
      )}

      {/* Animated active state content */}
      <span className="col-start-1 row-start-1 inline-flex items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={effectiveStatus}
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : STATE_SPRING
            }
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {activeIcon}
            {!iconOnly && activeLabel ? <span>{activeLabel}</span> : null}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
