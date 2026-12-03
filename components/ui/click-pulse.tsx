"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

interface PulseItem {
  id: number;
  x: number;
  y: number;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ClickPulse() {
  const reducedMotion = useReducedMotion();
  const [pulses, setPulses] = useState<PulseItem[]>([]);

  useEffect(() => {
    if (reducedMotion) return;

    let nextId = 0;

    const handlePointerDown = (event: PointerEvent) => {
      // Only trigger on primary click / tap
      if (event.button !== 0 && event.pointerType === "mouse") return;
      const id = ++nextId;
      setPulses((prev) => [
        ...prev.slice(-5),
        { id, x: event.clientX, y: event.clientY },
      ]);

      window.setTimeout(() => {
        setPulses((prev) => prev.filter((item) => item.id !== id));
      }, 420);
    };

    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      <AnimatePresence>
        {pulses.map((pulse) => (
          <motion.span
            key={pulse.id}
            initial={{ opacity: 0.65, scale: 0.25 }}
            animate={{ opacity: 0, scale: 1.85 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: EASE_OUT }}
            style={{
              left: pulse.x - 16,
              top: pulse.y - 16,
            }}
            className="absolute h-8 w-8 rounded-full border-[1.75px] border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
