"use client";

import { motion } from "motion/react";

const STEPS = [
  {
    number: "01",
    title: "Add your real profile",
    description: "Education, projects, and skills—entered once.",
    pillBg: "var(--tone-cobalt-pale)",
    pillColor: "#1e40af",
  },
  {
    number: "02",
    title: "Match & tailor with AI",
    description: "Spot strong fits and approve every resume edit.",
    pillBg: "var(--tone-purple-pale)",
    pillColor: "#5b21b6",
  },
  {
    number: "03",
    title: "Track every step",
    description: "Export PDF, apply on your terms, stay organized.",
    pillBg: "var(--tone-green-pale)",
    pillColor: "var(--status-positive)",
  },
] as const;

const REVEAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.45,
};

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 py-5 sm:py-6">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={REVEAL_SPRING}
          className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 sm:rounded-[28px] sm:p-10"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="max-w-xl space-y-1.5">
            <p className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              How It Works
            </p>
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
              Three steps. Full control.
            </h2>
          </div>

          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <motion.li
                key={step.number}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ ...REVEAL_SPRING, delay: index * 0.06 }}
                className="space-y-3 rounded-[22px] bg-[var(--surface-cream)] p-6"
              >
                <span
                  className="inline-flex rounded-full px-3 py-1 font-mono text-sm font-semibold"
                  style={{
                    backgroundColor: step.pillBg,
                    color: step.pillColor,
                  }}
                >
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  {step.title}
                </h3>
                <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
                  {step.description}
                </p>
              </motion.li>
            ))}
          </ol>
        </motion.div>
      </div>
    </section>
  );
}
