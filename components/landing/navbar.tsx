"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Xmark } from "iconoir-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface NavbarProps {
  onOpenEarlyAccess: () => void;
}

export function Navbar({ onOpenEarlyAccess }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <div
        className={`mx-auto flex h-14 max-w-[1200px] items-center justify-between rounded-full px-4 transition-all sm:px-5 ${
          scrolled
            ? "glass-surface border border-[var(--border-hairline)] shadow-sm"
            : "bg-[var(--surface-cream)]/85"
        }`}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.03em] text-[var(--ink-primary)]"
        >
          <Image
            src="/logo.png"
            alt="workslop logo"
            width={24}
            height={24}
            className="h-6 w-6 object-contain dark:invert"
            priority
          />
          <span>workslop</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-[var(--ink-secondary)] md:flex"
        >
          <a
            href="#features"
            className="transition-colors hover:text-[var(--ink-primary)]"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="transition-colors hover:text-[var(--ink-primary)]"
          >
            How it works
          </a>
          <button
            type="button"
            onClick={onOpenEarlyAccess}
            className="transition-colors hover:text-[var(--ink-primary)]"
          >
            Waitlist
          </button>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-full px-3.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--ink-primary)] px-4 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
          >
            Get started
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
          >
            {mobileOpen ? (
              <Xmark className="h-4 w-4" strokeWidth={2} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="mx-auto mt-2 max-w-[1200px] rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4 shadow-lg md:hidden">
          <div className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink-primary)]">
            <a
              href="#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-[var(--surface-cream)]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-[var(--surface-cream)]"
            >
              How it works
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenEarlyAccess();
              }}
              className="rounded-xl px-3 py-2 text-left hover:bg-[var(--surface-cream)]"
            >
              Join waitlist
            </button>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-[12px] bg-[var(--surface-cream)] text-xs font-semibold text-[var(--ink-primary)]"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-[12px] bg-[var(--ink-primary)] text-xs font-semibold text-[var(--ink-inverse)]"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
