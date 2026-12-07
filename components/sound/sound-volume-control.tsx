"use client";

import { useSound } from "@/components/sound/sound-provider";
import { SoundToggle } from "@/components/sound/sound-toggle";
import { Slider } from "@/components/ui/motion-slider";
import { cn } from "@/lib/utils";

interface SoundVolumeControlProps {
  variant?: "full" | "compact";
  className?: string;
}

export function SoundVolumeControl({
  variant = "full",
  className,
}: SoundVolumeControlProps) {
  const { enabled, volume, mounted, setSoundVolume, play } = useSound();

  const effectiveVolume = mounted ? (enabled ? volume : 0) : 45;

  function handleValueChange(next: number | readonly number[]) {
    const nextVal = Array.isArray(next) ? next[0] : next;
    if (typeof nextVal === "number" && Number.isFinite(nextVal)) {
      setSoundVolume(nextVal);
    }
  }

  function handleValueCommitted(next: number | readonly number[]) {
    const nextVal = Array.isArray(next) ? next[0] : next;
    if (typeof nextVal === "number" && nextVal > 0) {
      play("tap");
    }
  }

  if (variant === "compact") {
    return (
      <div
        data-cuelume-silent=""
        className={cn("space-y-2 rounded-xl px-3 py-2", className)}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted)]">
            Sounds
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
              {effectiveVolume}%
            </span>
            <SoundToggle className="h-7 w-7" />
          </div>
        </div>
        <Slider
          value={[effectiveVolume]}
          min={0}
          max={100}
          step={5}
          aria-label="Interaction sound volume"
          onValueChange={handleValueChange}
          onValueCommitted={handleValueCommitted}
        />
      </div>
    );
  }

  return (
    <div
      data-cuelume-silent=""
      className={cn(
        "space-y-3 rounded-[18px] bg-[var(--surface-elevated)] px-4 py-3.5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Interaction sounds
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            Subtle audio feedback on buttons, navigation &amp; saves
          </p>
        </div>
        <SoundToggle />
      </div>

      <div className="flex items-center gap-3 pt-0.5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Volume
        </span>
        <div className="flex-1">
          <Slider
            value={[effectiveVolume]}
            min={0}
            max={100}
            step={5}
            aria-label="Interaction sound volume"
            onValueChange={handleValueChange}
            onValueCommitted={handleValueCommitted}
          />
        </div>
        <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ink-secondary)]">
          {effectiveVolume}%
        </span>
      </div>
    </div>
  );
}
