"use client";

import { motion, useReducedMotion } from "motion/react";

const STEPS = [
  {
    serial: "01",
    title: "Import your CV or build your profile",
    description:
      "Upload your PDF resume for instant auto-fill, or add your school, skills, and real projects in under two minutes.",
  },
  {
    serial: "02",
    title: "Match roles & tailor truthfully",
    description:
      "Browse curated PH internships and fresh-grad openings with transparent skill scores, then review Gemini suggestions side by side.",
  },
  {
    serial: "03",
    title: "Track every stage on Kanban",
    description:
      "Drag applications from Saved to Offer, set follow-up reminders, and keep every interview note in one calm place.",
  },
] as const;

export function HowItWorks() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] space-y-10">
        <div className="max-w-xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            HOW IT WORKS
          </p>
          <h2 className="text-3xl font-bold leading-[1.1] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-4xl">
            From student profile to offer letter in three steps.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-[26px] bg-[var(--surface-cream)] p-4 md:grid-cols-3 sm:p-5">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.serial}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{
                type: "spring",
                bounce: 0,
                duration: 0.45,
                delay: prefersReducedMotion ? 0 : index * 0.06,
              }}
              className="flex flex-col justify-between gap-6 rounded-[20px] bg-[var(--surface-elevated)] p-6"
            >
              <span className="font-mono text-3xl font-semibold tracking-[-0.04em] text-[var(--ink-tertiary)]">
                {step.serial}
              </span>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-[var(--ink-primary)]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
