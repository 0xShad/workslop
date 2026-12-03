"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface TextOutAnimProps {
  text: string;
  stepKey: string | number;
  blurPx?: number;
  staggerSec?: number;
  className?: string;
}

/**
 * Staggered blur-in / blur-out text transition inspired by Framer's TextOutAnim.
 * Animates word-by-word with spring entrance and reverse-stagger blur exit so
 * multi-line iMessage bubbles wrap naturally without splitting words.
 */
export function TextOutAnim({
  text,
  stepKey,
  blurPx = 8,
  staggerSec = 0.026,
  className = "",
}: TextOutAnimProps) {
  const prefersReducedMotion = useReducedMotion();
  const words = text.split(" ");

  if (prefersReducedMotion) {
    return <p className={className}>{text}</p>;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.p
        key={stepKey}
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={{
          hidden: {},
          visible: {
            transition: { staggerChildren: staggerSec },
          },
          exit: {
            transition: {
              staggerChildren: staggerSec / 2,
              staggerDirection: -1,
            },
          },
        }}
        className={className}
      >
        {words.map((word, idx) => (
          <motion.span
            key={`${stepKey}-${idx}`}
            variants={{
              hidden: {
                opacity: 0,
                filter: `blur(${blurPx}px)`,
                y: 8,
              },
              visible: {
                opacity: 1,
                filter: "blur(0px)",
                y: 0,
                transition: {
                  type: "spring",
                  damping: 14,
                  stiffness: 130,
                },
              },
              exit: {
                opacity: 0,
                filter: `blur(${blurPx}px)`,
                y: -6,
                transition: {
                  type: "tween",
                  ease: "easeIn",
                  duration: 0.18,
                },
              },
            }}
            style={{
              display: "inline-block",
              willChange: "opacity, filter, transform",
            }}
          >
            {word}
            {idx < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        ))}
      </motion.p>
    </AnimatePresence>
  );
}
