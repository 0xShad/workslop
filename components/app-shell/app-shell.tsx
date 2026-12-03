"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  Bell,
  Bookmark,
  ChatBubble,
  Community,
  HomeSimple,
  LogOut,
  Megaphone,
  Menu,
  NavArrowDown,
  Page,
  PageEdit,
  Search,
  Settings,
  Spark,
  Suitcase,
  User,
  Xmark,
} from "iconoir-react";
import { signOutAction } from "@/lib/auth/actions";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { ShellUserInfo } from "@/components/app-shell/sidebar-user-badge";

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  match: (pathname: string, savedParam: boolean) => boolean;
  showAppCount?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/app",
    label: "Home",
    icon: HomeSimple,
    match: (pathname) => pathname === "/app",
  },
  {
    href: "/app/jobs",
    label: "Find jobs",
    icon: Search,
    match: (pathname, saved) => pathname.startsWith("/app/jobs") && !saved,
  },
  {
    href: "/app/applications",
    label: "Applications",
    icon: Suitcase,
    match: (pathname) => pathname.startsWith("/app/applications"),
    showAppCount: true,
  },
  {
    href: "/app/studio",
    label: "AI resume",
    icon: Page,
    match: (pathname) =>
      pathname.startsWith("/app/studio") || pathname.startsWith("/app/resumes"),
  },
  {
    href: "/app/jobs?saved=1",
    label: "Saved jobs",
    icon: Bookmark,
    match: (pathname, saved) => pathname.startsWith("/app/jobs") && saved,
  },
  {
    href: "/app/community",
    label: "Community",
    icon: Community,
    match: (pathname) => pathname.startsWith("/app/community"),
  },
];

const NAV_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

const MODAL_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.32,
};

interface AppShellProps {
  children: ReactNode;
  userInfo: ShellUserInfo | null;
}

export function AppShell({ children, userInfo }: AppShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<"whats-new" | "feedback" | null>(
    null
  );
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);

  const isOnboardingRoute = pathname.startsWith("/app/onboarding");
  const isSavedFilter = searchParams.get("saved") === "1";

  useEffect(() => {
    if (!drawerOpen && !accountMenuOpen && !notifOpen && !infoModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        setAccountMenuOpen(false);
        setNotifOpen(false);
        setInfoModal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, accountMenuOpen, notifOpen, infoModal]);

  if (isOnboardingRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[var(--surface-cream)] text-[var(--ink-primary)]">
          {children}
        </div>
      </MotionConfig>
    );
  }

  const displayName = userInfo?.displayName ?? "Student";
  const firstName = userInfo?.firstName ?? "Student";
  const initials = userInfo?.initials ?? "ST";
  const planSubtitle = userInfo?.planSubtitle ?? "Student · Free plan";
  const applicationsCount = userInfo?.applicationsCount ?? 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
        {/* Mobile sticky topbar (< lg) */}
        <header className="glass-surface no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-hairline)] px-4 lg:hidden">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.03em] text-[var(--ink-primary)]"
          >
            <Image
              src="/logo.png"
              alt="workslop logo"
              width={22}
              height={22}
              className="h-[22px] w-[22px] object-contain dark:invert"
              priority
            />
            <span>workslop</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)]"
            >
              <Menu className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </header>

        {/* Centered Figma Desktop Shell (max-w-[1320px], 216px sidebar + 56px gap + fluid dashboard) */}
        <div className="mx-auto flex w-full max-w-[1320px] items-start gap-8 px-4 py-4 sm:px-6 lg:gap-14 lg:px-8 lg:py-5">
          {/* Desktop Sidebar (matches Figma 216px layout) */}
          <aside
            aria-label="Workspace navigation"
            className="no-print sticky top-5 hidden h-[calc(100vh-2.5rem)] w-[216px] shrink-0 flex-col justify-between lg:flex"
          >
            <div className="flex flex-col gap-5">
              {/* Brand wordmark */}
              <Link href="/app" className="flex flex-col gap-0.5 pl-3">
                <span className="inline-flex items-center gap-2">
                  <Image
                    src="/logo.png"
                    alt="workslop logo"
                    width={24}
                    height={24}
                    className="h-6 w-6 object-contain dark:invert"
                    priority
                  />
                  <span className="text-[25px] font-bold leading-[1.2] tracking-[-0.03em] text-[var(--ink-primary)]">
                    workslop
                  </span>
                </span>
                <span className="text-[10px] font-normal text-[var(--ink-muted)]">
                  Your first step. Your next chapter.
                </span>
              </Link>

              {/* Primary nav */}
              <nav className="flex flex-col gap-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.match(pathname, isSavedFilter);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex h-[46px] items-center gap-3 rounded-[30px] px-4 text-[15px] transition-colors ${
                        active
                          ? "font-medium text-[var(--ink-primary)]"
                          : "font-normal text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]/60 hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="app-nav-active"
                          transition={
                            prefersReducedMotion ? { duration: 0 } : NAV_SPRING
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[30px] bg-[var(--surface-cream)]"
                        />
                      ) : null}
                      <Icon
                        className="relative z-10 h-5 w-5 shrink-0"
                        strokeWidth={1.8}
                      />
                      <span className="relative z-10 flex-1 truncate">
                        {item.label}
                      </span>
                      {item.showAppCount && applicationsCount > 0 ? (
                        <span className="relative z-10 rounded-[8px] bg-[var(--surface-cream)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          {applicationsCount}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Bottom support & account block */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 rounded-[24px] bg-[#0b0c0b] px-4 py-2.5 text-white dark:bg-[#2a2a2d]">
                <Spark className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span className="truncate text-[11px] font-semibold">
                  Built for your first big step
                </span>
              </div>

              <div className="flex flex-col items-start gap-2.5 pl-4">
                <button
                  type="button"
                  onClick={() => setInfoModal("whats-new")}
                  className="inline-flex items-center gap-3 text-[13px] font-normal text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
                >
                  <Megaphone className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>What&apos;s new</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackSent(false);
                    setFeedbackText("");
                    setInfoModal("feedback");
                  }}
                  className="inline-flex items-center gap-3 text-[13px] font-normal text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
                >
                  <ChatBubble className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Send feedback</span>
                </button>
              </div>

              <Link
                href="/app/profile"
                className="flex items-center gap-3 rounded-[24px] bg-[var(--surface-cream)] px-3.5 py-3.5 transition-colors hover:bg-[var(--surface-stone)]/70"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-ink)]">
                  {initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-[var(--ink-primary)]">
                    {displayName}
                  </span>
                  <span className="block truncate text-[11px] font-normal text-[var(--ink-muted)]">
                    {planSubtitle}
                  </span>
                </span>
              </Link>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <main className="min-w-0 flex-1 overflow-x-clip">
            {/* Desktop Top-Right Account Bar (matches Figma Account bar) */}
            <div className="no-print mb-4 hidden h-[42px] items-center justify-end gap-3 lg:flex">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setAccountMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-[24px] bg-[var(--surface-cream)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                >
                  <Bell className="h-5 w-5" strokeWidth={1.8} />
                </button>

                <AnimatePresence>
                  {notifOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={MODAL_SPRING}
                      className="absolute right-0 top-12 z-40 w-72 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4"
                      style={{ boxShadow: "var(--shadow-modal)" }}
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                        Notifications
                      </p>
                      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                        You&apos;re all caught up! Check{" "}
                        <Link
                          href="/app/applications"
                          onClick={() => setNotifOpen(false)}
                          className="font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          Applications
                        </Link>{" "}
                        for interview reminders.
                      </p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-expanded={accountMenuOpen}
                  className="inline-flex h-[42px] items-center gap-2.5 rounded-[30px] bg-[var(--surface-cream)] py-[5px] pl-[5px] pr-3 text-[13px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-ink)]">
                    {initials}
                  </span>
                  <span>{firstName}</span>
                  <NavArrowDown className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={2} />
                </button>

                <AnimatePresence>
                  {accountMenuOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={MODAL_SPRING}
                      className="absolute right-0 top-12 z-40 w-56 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-2"
                      style={{ boxShadow: "var(--shadow-modal)" }}
                    >
                      <Link
                        href="/app/resumes"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
                      >
                        <PageEdit className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.8} />
                        <span>Resume builder</span>
                      </Link>
                      <Link
                        href="/app/profile"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
                      >
                        <User className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.8} />
                        <span>My profile</span>
                      </Link>
                      <Link
                        href="/app/settings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)]"
                      >
                        <Settings className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.8} />
                        <span>Settings</span>
                      </Link>

                      <div className="my-1.5 flex items-center justify-between rounded-xl px-3 py-1.5">
                        <span className="text-xs font-medium text-[var(--ink-muted)]">
                          Appearance
                        </span>
                        <ThemeToggle />
                      </div>

                      <div className="my-1 border-t border-[var(--border-hairline)]" />

                      <form action={signOutAction}>
                        <button
                          type="submit"
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger-soft)]"
                        >
                          <LogOut className="h-4 w-4" strokeWidth={1.8} />
                          <span>Sign out</span>
                        </button>
                      </form>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>

            <div className="app-main-container w-full">{children}</div>
          </main>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {drawerOpen ? (
            <div
              className="no-print fixed inset-0 z-50 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Workspace navigation"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setDrawerOpen(false)}
                className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-xs"
              />
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
                animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
                transition={MODAL_SPRING}
                className="fixed inset-y-0 left-0 z-10 flex w-[min(86vw,300px)] flex-col justify-between bg-[var(--surface-canvas)] p-5 shadow-xl"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <Link
                      href="/app"
                      onClick={() => setDrawerOpen(false)}
                      className="inline-flex items-center gap-2 text-xl font-bold tracking-[-0.03em]"
                    >
                      <Image
                        src="/logo.png"
                        alt="workslop logo"
                        width={22}
                        height={22}
                        className="h-[22px] w-[22px] object-contain dark:invert"
                      />
                      <span>workslop</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Close navigation menu"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-cream)]"
                    >
                      <Xmark className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>

                  <nav className="flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = item.match(pathname, isSavedFilter);
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex h-11 items-center gap-3 rounded-full px-4 text-[15px] ${
                            active
                              ? "bg-[var(--surface-cream)] font-semibold text-[var(--ink-primary)]"
                              : "text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]/60"
                          }`}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.8} />
                          <span className="flex-1">{item.label}</span>
                          {item.showAppCount && applicationsCount > 0 ? (
                            <span className="rounded-md bg-[var(--surface-cream)] px-2 py-0.5 text-xs font-medium text-[var(--ink-muted)]">
                              {applicationsCount}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}
                    <Link
                      href="/app/resumes"
                      onClick={() => setDrawerOpen(false)}
                      className="flex h-11 items-center gap-3 rounded-full px-4 text-[15px] text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]/60"
                    >
                      <PageEdit className="h-5 w-5" strokeWidth={1.8} />
                      <span>Resume builder</span>
                    </Link>
                    <Link
                      href="/app/settings"
                      onClick={() => setDrawerOpen(false)}
                      className="flex h-11 items-center gap-3 rounded-full px-4 text-[15px] text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]/60"
                    >
                      <Settings className="h-5 w-5" strokeWidth={1.8} />
                      <span>Settings</span>
                    </Link>
                  </nav>
                </div>

                <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                  <Link
                    href="/app/profile"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3 rounded-[20px] bg-[var(--surface-cream)] p-3"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-ink)]">
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                        {displayName}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ink-muted)]">
                        {planSubtitle}
                      </p>
                    </div>
                  </Link>

                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--surface-cream)] text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={1.8} />
                      <span>Sign out</span>
                    </button>
                  </form>
                </div>
              </motion.div>
            </div>
          ) : null}
        </AnimatePresence>

        {/* What's new & Feedback spring modal */}
        <AnimatePresence>
          {infoModal ? (
            <div
              className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setInfoModal(null)}
                className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={MODAL_SPRING}
                className="relative z-10 w-full max-w-md rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6"
                style={{ boxShadow: "var(--shadow-modal)" }}
              >
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  aria-label="Close modal"
                  className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]"
                >
                  <Xmark className="h-4 w-4" strokeWidth={2} />
                </button>

                {infoModal === "whats-new" ? (
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                      What&apos;s new in workslop
                    </h2>
                    <ul className="space-y-3 text-sm text-[var(--ink-secondary)]">
                      <li className="rounded-2xl bg-[var(--surface-cream)] p-3.5">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          AI Resume Studio (Gemini)
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          Review side-by-side truthful suggestions before applying
                          them to your resume.
                        </p>
                      </li>
                      <li className="rounded-2xl bg-[var(--surface-cream)] p-3.5">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          Transparent PH Job Matching
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          See matched skills and growth areas across curated
                          internships and fresh-grad roles.
                        </p>
                      </li>
                    </ul>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                      Send feedback
                    </h2>
                    {feedbackSent ? (
                      <p className="rounded-2xl bg-[var(--tone-green-pale)] p-4 text-sm font-medium text-[#17643a]">
                        Thanks for sharing! Your note helps make workslop better
                        for students and fresh grads.
                      </p>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!feedbackText.trim()) return;
                          setFeedbackSent(true);
                        }}
                        className="space-y-3"
                      >
                        <textarea
                          rows={4}
                          value={feedbackText}
                          onChange={(e) => setFeedbackText(e.target.value)}
                          placeholder="Tell us what would help your internship or job search most..."
                          className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0b0c0b] text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0b0c0b]"
                        >
                          Submit feedback
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
