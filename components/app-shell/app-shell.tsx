"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  KanbanBoard,
  LogOut,
  Menu,
  Page,
  Spark,
  Suitcase,
  User,
  ViewGrid,
  Xmark,
} from "iconoir-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { signOutAction } from "@/lib/auth/actions";

interface AppShellProps {
  children: ReactNode;
  userBadge: ReactNode;
}

const APP_NAV_ITEMS = [
  { href: "/app", label: "Dashboard", icon: ViewGrid, exact: true },
  { href: "/app/jobs", label: "Jobs", icon: Suitcase, exact: false },
  { href: "/app/resumes", label: "Resumes", icon: Page, exact: false },
  { href: "/app/studio", label: "AI Studio", icon: Spark, exact: false },
  {
    href: "/app/applications",
    label: "Applications",
    icon: KanbanBoard,
    exact: false,
  },
  { href: "/app/profile", label: "Profile", icon: User, exact: false },
] as const;

const NAV_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.34,
};

const DRAWER_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

function isNavItemActive(pathname: string, href: string, exact: boolean): boolean {
  if (exact) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, userBadge }: AppShellProps) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isOnboardingRoute = pathname.startsWith("/app/onboarding");
  const isWideWorkspaceRoute =
    pathname.startsWith("/app/resumes/") && pathname !== "/app/resumes";

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  if (isOnboardingRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[var(--surface-cream)] text-[var(--ink-primary)]">
          {children}
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--surface-cream)] text-[var(--ink-primary)] md:flex">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Workspace sidebar"
          className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[var(--border-hairline)] md:bg-[var(--surface-elevated)]"
        >
          <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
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
            </Link>
            <span className="rounded-full bg-[var(--surface-cream)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">
              MVP
            </span>
          </div>

          <nav
            aria-label="Workspace navigation"
            className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          >
            {APP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item.href, item.exact);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "text-[var(--accent-ink)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="app-nav-active"
                      transition={
                        prefersReducedMotion ? { duration: 0.14 } : NAV_SPRING
                      }
                      className="absolute inset-0 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)]"
                    />
                  ) : null}
                  <Icon
                    className={`relative z-10 h-[18px] w-[18px] shrink-0 ${
                      active
                        ? "text-[var(--accent-primary)]"
                        : "text-[var(--ink-muted)]"
                    }`}
                    strokeWidth={1.9}
                  />
                  <span className="relative z-10 truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="space-y-2.5 border-t border-[var(--border-hairline)] p-3">
            <ThemeToggle variant="row" />
            {userBadge}
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
              >
                <LogOut className="h-4 w-4" strokeWidth={2} />
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </aside>

        {/* Mobile Sticky Frosted-Glass Topbar */}
        <header className="glass-surface sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4 md:hidden">
          <Link
            href="/app"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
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
          </Link>

          <div className="flex items-center gap-1.5">
            <ThemeToggle variant="icon" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-app-drawer"
              aria-label={mobileMenuOpen ? "Close workspace menu" : "Open workspace menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
            >
              {mobileMenuOpen ? (
                <Xmark className="h-4 w-4" strokeWidth={2} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={2} />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Slide-Over Menu Drawer */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <div className="fixed inset-0 z-40 md:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-[2px]"
                aria-hidden="true"
              />

              <motion.aside
                id="mobile-app-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Workspace navigation menu"
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { x: "100%" }
                }
                animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
                transition={
                  prefersReducedMotion ? { duration: 0.16 } : DRAWER_SPRING
                }
                style={{ boxShadow: "var(--shadow-modal)" }}
                className="fixed inset-y-0 right-0 flex w-[min(86vw,320px)] flex-col border-l border-[var(--border-hairline)] bg-[var(--surface-elevated)]"
              >
                <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4">
                  <Link
                    href="/app"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
                  >
                    <Image
                      src="/logo.png"
                      alt="workslop logo"
                      width={22}
                      height={22}
                      className="h-[22px] w-[22px] object-contain"
                    />
                    <span>workslop</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close workspace menu"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-primary)]"
                  >
                    <Xmark className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>

                <nav
                  aria-label="Mobile workspace navigation"
                  className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
                >
                  {APP_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(
                      pathname,
                      item.href,
                      item.exact
                    );

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition-colors ${
                          active
                            ? "border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                            : "text-[var(--ink-secondary)] hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
                        }`}
                      >
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 ${
                            active
                              ? "text-[var(--accent-primary)]"
                              : "text-[var(--ink-muted)]"
                          }`}
                          strokeWidth={1.9}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                <div className="space-y-2.5 border-t border-[var(--border-hairline)] p-3">
                  <ThemeToggle variant="row" />
                  {userBadge}
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={2} />
                      <span>Sign out</span>
                    </button>
                  </form>
                </div>
              </motion.aside>
            </div>
          ) : null}
        </AnimatePresence>

        {/* Main Workspace Content */}
        <main className="min-w-0 flex-1 overflow-x-clip">
          <div
            className={`app-main-container mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8 ${
              isWideWorkspaceRoute ? "max-w-7xl" : "max-w-5xl"
            }`}
          >
            {children}
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
