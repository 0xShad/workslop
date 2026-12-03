"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface BlurredTextTickerProps {
  texts: readonly string[];
  speed?: number;
  blurPx?: number;
  gap?: number;
  alignment?: "left" | "center" | "right";
  className?: string;
}

const TICKER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const REPEAT_COUNT = 60;

/**
 * Vertical 3-row blurred text drum ticker inspired by Framer's Ticker_Blurred_Text.
 * Active center line is razor-sharp while adjacent lines softly blur and dissolve.
 */
export function BlurredTextTicker({
  texts,
  speed = 2400,
  blurPx = 4.5,
  gap = 8,
  alignment = "center",
  className = "",
}: BlurredTextTickerProps) {
  const prefersReducedMotion = useReducedMotion();

  const currentItems = useMemo(() => {
    const cleaned = texts.map((t) => t.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ["Students"];
  }, [texts]);
  const itemCount = currentItems.length;

  const baseTrackOffset = useMemo(
    () => itemCount * Math.floor(REPEAT_COUNT / 2),
    [itemCount]
  );

  const [index, setIndex] = useState(baseTrackOffset);
  const [instantSnap, setInstantSnap] = useState(false);

  // Advance drum every `speed` ms
  useEffect(() => {
    if (prefersReducedMotion || itemCount <= 1) return;
    const delay = Math.max(600, speed);
    const id = window.setTimeout(() => {
      setInstantSnap(false);
      setIndex((v) => v + 1);
    }, delay);
    return () => window.clearTimeout(id);
  }, [index, speed, prefersReducedMotion, itemCount]);

  // Seamless wrap-around reset far from visible viewport
  useEffect(() => {
    if (itemCount <= 1) return;
    const maxSafe = itemCount * (REPEAT_COUNT - 3);
    if (index < maxSafe) return;
    const frame = requestAnimationFrame(() => {
      setInstantSnap(true);
      setIndex(baseTrackOffset + (index % itemCount));
    });
    return () => cancelAnimationFrame(frame);
  }, [index, itemCount, baseTrackOffset]);

  const repeatedItems = useMemo(
    () => Array.from({ length: REPEAT_COUNT }, () => currentItems).flat(),
    [currentItems]
  );

  const rowHeight = 56;
  const stepHeight = rowHeight + gap;
  const translateY = -(index * stepHeight - stepHeight);

  const alignClass =
    alignment === "left"
      ? "items-start text-left"
      : alignment === "right"
        ? "items-end text-right"
        : "items-center text-center";

  if (prefersReducedMotion) {
    return (
      <div className={`flex flex-col ${alignClass} ${className}`}>
        <span className="text-3xl font-bold leading-[1.15] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl">
          {currentItems[0]}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{
        height: rowHeight * 3 + gap * 2,
        maskImage:
          "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
      }}
    >
      <motion.div
        animate={{ y: translateY }}
        transition={{
          duration: instantSnap ? 0 : 0.9,
          ease: TICKER_EASE,
        }}
        className={`flex flex-col ${alignClass}`}
        style={{ gap }}
      >
        {repeatedItems.map((label, trackIdx) => {
          const distance = Math.abs(trackIdx - index);
          const isActive = distance === 0;
          const isNear = distance <= 2;

          return (
            <div
              key={trackIdx}
              style={{
                height: rowHeight,
                filter: isActive ? "blur(0px)" : `blur(${blurPx}px)`,
                opacity: isActive ? 1 : isNear ? 0.34 : 0,
                transition: instantSnap
                  ? "none"
                  : "filter 0.7s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1), color 0.7s ease",
              }}
              className={`flex shrink-0 items-center text-2xl font-bold leading-none tracking-[-0.035em] sm:text-5xl ${
                isActive
                  ? "text-[var(--ink-primary)]"
                  : "text-[var(--ink-muted)]"
              }`}
            >
              {label}
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
