"use client";

import { useReducedMotion } from "motion/react";

export interface RetroGridProps {
  angle?: number;
  cellSize?: number;
  opacity?: number;
  lineColor?: string;
  fadeColor?: string;
  fadeHeight?: number;
  perspective?: number;
  animationSpeed?: number;
  className?: string;
}

/**
 * Animated perspective RetroGrid background inspired by Framer's RetroGrid.
 * Uses pure CSS keyframes for zero-jank GPU scrolling and honors prefers-reduced-motion.
 */
export function RetroGrid({
  angle = 65,
  cellSize = 56,
  opacity = 0.48,
  lineColor = "rgba(11, 12, 11, 0.16)",
  fadeColor = "var(--surface-cream)",
  fadeHeight = 86,
  perspective = 200,
  animationSpeed = 12,
  className = "",
}: RetroGridProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{
        perspective: `${perspective}px`,
        opacity,
      }}
    >
      {/* Perspective tilted infinite grid */}
      <div
        className="absolute inset-0"
        style={{
          transform: `rotateX(${angle}deg)`,
          transformOrigin: "center top",
        }}
      >
        <div
          className={
            prefersReducedMotion
              ? "retro-grid-plane"
              : "retro-grid-plane retro-grid-animate"
          }
          style={
            {
              position: "absolute",
              inset: "-50% -30% -50% -30%",
              backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
              backgroundRepeat: "repeat",
              backgroundSize: `${cellSize}px ${cellSize}px`,
              ["--retro-cell" as string]: `${cellSize}px`,
              ["--retro-speed" as string]: `${animationSpeed}s`,
            } as React.CSSProperties
          }
        />
      </div>

      {/* Horizon top fade into page surface */}
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: `${fadeHeight}%`,
          background: `linear-gradient(to bottom, ${fadeColor} 12%, transparent 100%)`,
        }}
      />

      {/* Soft bottom edge fade */}
      <div
        className="absolute inset-x-0 bottom-0 h-24"
        style={{
          background: `linear-gradient(to top, ${fadeColor} 0%, transparent 100%)`,
        }}
      />
    </div>
  );
}
