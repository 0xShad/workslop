"use client";

import { motion, useReducedMotion, type MotionValue } from "motion/react";

interface HeroGridBackgroundProps {
  pointerX?: MotionValue<number>;
  pointerY?: MotionValue<number>;
}

export function HeroGridBackground({
  pointerX,
  pointerY,
}: HeroGridBackgroundProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden bg-white bg-[linear-gradient(to_right,#f0f0f0_1px,transparent_1px),linear-gradient(to_bottom,#f0f0f0_1px,transparent_1px)] bg-[size:6rem_4rem]"
    >
      {/* Subtle pointer-follow wrapper */}
      <motion.div
        style={
          !reducedMotion && pointerX && pointerY
            ? { x: pointerX, y: pointerY }
            : undefined
        }
        className="absolute inset-0 flex items-center justify-center"
      >
        {/* Calm ambient drifting Sky Blue (#C9EBFF) glow */}
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  x: [-55, 65, -25, -55],
                  y: [-30, 28, -40, -30],
                  scale: [1, 1.09, 0.96, 1],
                }
          }
          transition={{
            duration: 16,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="h-[560px] w-[720px] rounded-full bg-[radial-gradient(circle_closest-side,#C9EBFF,rgba(201,235,255,0.45)_52%,transparent_100%)] blur-2xl"
        />
      </motion.div>

      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[var(--surface-cream)]" />
    </div>
  );
}

export const Component = HeroGridBackground;
export default HeroGridBackground;
