"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SoundHigh, SoundOff } from "iconoir-react";
import { useSound } from "@/components/sound/sound-provider";
import { cn } from "@/lib/utils";

interface SoundToggleProps {
  variant?: "icon" | "row";
  className?: string;
}

const ICON_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.28,
};

export function SoundToggle({
  variant = "icon",
  className,
}: SoundToggleProps) {
  const { enabled, mounted, toggleSound } = useSound();
  const prefersReducedMotion = useReducedMotion();

  const isOn = mounted ? enabled : true;
  const label = isOn
    ? "Mute interaction sounds"
    : "Enable interaction sounds";

  const iconContent = (
    <span className="relative inline-flex h-4 w-4 items-center justify-center">
      <AnimatePresence mode="wait" initial={false}>
        {isOn ? (
          <motion.span
            key="sound-on"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.72, rotate: -18 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, rotate: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.72, rotate: 18 }
            }
            transition={prefersReducedMotion ? { duration: 0.14 } : ICON_SPRING}
            className="inline-flex items-center justify-center"
          >
            <SoundHigh className="h-4 w-4" strokeWidth={2} />
          </motion.span>
        ) : (
          <motion.span
            key="sound-off"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.72, rotate: 18 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, rotate: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.72, rotate: -18 }
            }
            transition={prefersReducedMotion ? { duration: 0.14 } : ICON_SPRING}
            className="inline-flex items-center justify-center"
          >
            <SoundOff className="h-4 w-4" strokeWidth={2} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );

  if (variant === "row") {
    return (
      <button
        type="button"
        onClick={toggleSound}
        data-cuelume-silent=""
        aria-pressed={isOn}
        aria-label={label}
        title={label}
        className={cn(
          "flex w-full items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]",
          className
        )}
      >
        <span className="inline-flex items-center gap-2.5">
          {iconContent}
          <span>Interaction sounds</span>
        </span>
        <span className="rounded-full bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
          {isOn ? "On" : "Muted"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleSound}
      data-cuelume-silent=""
      aria-pressed={isOn}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]",
        className
      )}
    >
      {iconContent}
    </button>
  );
}
