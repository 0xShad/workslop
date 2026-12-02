"use client";

export function getMatchTone(score: number): {
  label: string;
  badgeClass: string;
  barClass: string;
  dotClass: string;
} {
  if (score >= 75) {
    return {
      label: "Strong Match",
      badgeClass:
        "border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] text-[var(--status-positive)]",
      barClass: "bg-[var(--status-positive)]",
      dotClass: "bg-[var(--status-positive)]",
    };
  }

  if (score >= 50) {
    return {
      label: "Good Match",
      badgeClass:
        "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]",
      barClass: "bg-[var(--accent-primary)]",
      dotClass: "bg-[var(--accent-primary)]",
    };
  }

  return {
    label: "Growing Match",
    badgeClass:
      "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)]",
    barClass: "bg-[var(--ink-muted)]",
    dotClass: "bg-[var(--ink-muted)]",
  };
}

interface MatchScoreBadgeProps {
  score: number;
  showLabel?: boolean;
  size?: "sm" | "md";
}

export function MatchScoreBadge({
  score,
  showLabel = false,
  size = "sm",
}: MatchScoreBadgeProps) {
  const tone = getMatchTone(score);

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold tabular-nums ${
        tone.badgeClass
      } ${
        size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[11px]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${tone.dotClass}`}
        aria-hidden="true"
      />
      <span>{score}%</span>
      {showLabel ? <span className="font-medium">· {tone.label}</span> : null}
    </span>
  );
}
