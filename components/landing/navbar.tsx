"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from "motion/react";
import { ArrowRight, Menu, Xmark } from "iconoir-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface NavbarProps {
  onOpenEarlyAccess: () => void;
}

const NAV_LINKS = [
  { href: "#preview", label: "Preview" },
  { href: "#reviews", label: "Stories" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
] as const;

const ISLAND_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

export function Navbar({ onOpenEarlyAccess }: NavbarProps) {
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 36;
    if (nextScrolled !== scrolled) {
      setScrolled(nextScrolled);
    }
  });

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  return (
    <>
      <motion.div
        style={{ scaleX }}
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[var(--accent-primary)]"
        aria-hidden="true"
      />

      {/* Tap-outside backdrop when mobile Dynamic Island is expanded */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-30 bg-[var(--surface-scrim)]/50 backdrop-blur-[2px] md:hidden"
            aria-hidden="true"
          />
        ) : null}
      </AnimatePresence>

      {/* Centered Dynamic-Island floating navbar */}
      <header className="pointer-events-none sticky top-4 z-40 flex h-20 items-start justify-center px-4 pt-3">
        <motion.div
          layout
          transition={ISLAND_SPRING}
          style={{
            boxShadow:
              scrolled || mobileOpen
                ? "var(--shadow-island-scrolled)"
                : "var(--shadow-island)",
          }}
          className={`glass-surface pointer-events-auto w-full max-w-md overflow-hidden border border-[var(--border-hairline)] md:w-auto md:max-w-none ${
            mobileOpen ? "rounded-[24px] md:rounded-full" : "rounded-full"
          }`}
        >
          {/* Top bar row */}
          <div
            className={`flex items-center justify-between transition-[padding,gap] duration-300 md:justify-start ${
              scrolled
                ? "px-3 py-1.5 md:gap-4 md:px-3.5"
                : "px-3.5 py-2 md:gap-6 md:px-4.5"
            }`}
          >
            <a
              href="#"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 pl-1 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
            >
              <Image
                src="/logo.png"
                alt="workslop logo"
                width={24}
                height={24}
                className="h-6 w-6 object-contain"
                priority
              />
              <span>workslop</span>
            </a>

            {/* Desktop links */}
            <nav
              aria-label="Primary"
              className="hidden items-center gap-0.5 text-sm font-medium text-[var(--ink-muted)] md:flex"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-full px-3 py-1.5 transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            {/* Desktop CTA */}
            <div className="hidden items-center gap-1.5 md:flex">
              <ThemeToggle className="border-transparent bg-transparent hover:bg-[var(--surface-cream)]" />
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
              >
                Sign in
              </Link>
              <button
                type="button"
                onClick={onOpenEarlyAccess}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-4 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
              >
                <span>Early Access</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            {/* Mobile actions */}
            <div className="flex items-center gap-1 md:hidden">
              <ThemeToggle className="border-transparent bg-transparent hover:bg-[var(--surface-cream)]" />
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-island-menu"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
              >
                {mobileOpen ? (
                  <Xmark className="h-5 w-5" strokeWidth={2} />
                ) : (
                  <Menu className="h-5 w-5" strokeWidth={2} />
                )}
              </button>
            </div>
          </div>

          {/* Mobile expandable Dynamic Island drawer */}
          <AnimatePresence initial={false}>
            {mobileOpen ? (
              <motion.div
                id="mobile-island-menu"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={ISLAND_SPRING}
                className="overflow-hidden border-t border-[var(--border-hairline)] md:hidden"
              >
                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-col gap-1 px-3 pb-3.5 pt-2.5"
                >
                  {NAV_LINKS.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-3.5 py-2.5 text-base font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
                    >
                      {link.label}
                    </a>
                  ))}

                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-base font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
                  >
                    Sign in
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenEarlyAccess();
                    }}
                    className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
                  >
                    <span>Join Early Access</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </button>
                </nav>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      </header>
    </>
  );
}
