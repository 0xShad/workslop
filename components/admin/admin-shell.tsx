"use client";

import { useState, type ComponentType, type ReactNode } from "react";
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
  ChatBubble,
  DatabaseBackup,
  Group,
  HomeSimple,
  LogOut,
  Menu,
  ShieldCheck,
  Xmark,
} from "iconoir-react";
import { signOutAction } from "@/lib/auth/actions";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { AuthenticatedAdmin } from "@/lib/admin/auth";

interface AdminNavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  match: (pathname: string) => boolean;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    href: "/admin",
    label: "Overview",
    icon: HomeSimple,
    match: (pathname) => pathname === "/admin",
  },
  {
    href: "/admin/users",
    label: "Users",
    icon: Group,
    match: (pathname) => pathname.startsWith("/admin/users"),
  },
  {
    href: "/admin/feedback",
    label: "Feedback",
    icon: ChatBubble,
    match: (pathname) => pathname.startsWith("/admin/feedback"),
  },
  {
    href: "/admin/backups",
    label: "DB Backups",
    icon: DatabaseBackup,
    match: (pathname) => pathname.startsWith("/admin/backups"),
  },
];

const NAV_SPRING = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

interface AdminShellProps {
  admin: AuthenticatedAdmin;
  children: ReactNode;
}

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)]/90 px-4 backdrop-blur-md lg:hidden">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-base font-bold tracking-[-0.03em] text-[var(--ink-primary)]"
          >
            <Image
              src="/workslop_newlogo.png"
              alt="workslop logo"
              width={24}
              height={24}
              className="h-6 w-6 rounded-[6px] object-contain"
            />
            <span>workslop</span>
            <span className="rounded-full bg-[#0b0c0b] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white dark:bg-white dark:text-[#0b0c0b]">
              Admin
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-cream)] text-[var(--ink-primary)]"
            >
              <Menu className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </header>

        {/* Centered Desktop Workspace */}
        <div className="mx-auto flex w-full max-w-[1320px] items-start gap-8 px-4 py-4 sm:px-6 lg:gap-14 lg:px-8 lg:py-5">
          {/* Dedicated Admin Sidebar (216px) */}
          <aside
            aria-label="Admin navigation"
            className="sticky top-5 hidden h-[calc(100vh-2.5rem)] w-[216px] shrink-0 flex-col justify-between lg:flex"
          >
            <div className="flex flex-col gap-5">
              <Link href="/admin" className="flex flex-col gap-1 pl-3">
                <span className="inline-flex items-center gap-2">
                  <Image
                    src="/workslop_newlogo.png"
                    alt="workslop logo"
                    width={26}
                    height={26}
                    className="h-[26px] w-[26px] rounded-[7px] object-contain"
                  />
                  <span className="text-[24px] font-bold leading-[1.2] tracking-[-0.03em] text-[var(--ink-primary)]">
                    workslop
                  </span>
                </span>
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#0b0c0b] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white dark:bg-white dark:text-[#0b0c0b]">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2.2} />
                  <span>Admin Console</span>
                </span>
              </Link>

              <nav className="flex flex-col gap-1.5">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.match(pathname);
                  return (
                    <Link
                      key={item.href}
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
                          layoutId="admin-nav-active"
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
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-[20px] bg-[var(--surface-cream)] px-3.5 py-2.5">
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  Appearance
                </span>
                <ThemeToggle />
              </div>

              <div className="rounded-[22px] bg-[var(--surface-cream)] p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b0c0b] text-xs font-bold text-white dark:bg-white dark:text-[#0b0c0b]">
                    AD
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {admin.fullName}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-muted)]">
                      {admin.email}
                    </p>
                  </div>
                </div>

                <form action={signOutAction} className="mt-3">
                  <button
                    type="submit"
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Sign out</span>
                  </button>
                </form>
              </div>
            </div>
          </aside>

          {/* Main Admin Workspace */}
          <main className="min-w-0 flex-1 overflow-x-clip pb-12">
            {children}
          </main>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {drawerOpen ? (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawerOpen(false)}
                className="fixed inset-0 bg-black/45 backdrop-blur-xs"
              />
              <motion.div
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }
                }
                animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
                transition={NAV_SPRING}
                className="relative z-10 flex h-full w-72 flex-col justify-between bg-[var(--surface-canvas)] p-5 shadow-xl"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-base font-bold text-[var(--ink-primary)]">
                      <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
                      <span>Admin Console</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Close navigation"
                      className="rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]"
                    >
                      <Xmark className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                  </div>

                  <nav className="flex flex-col gap-1.5">
                    {ADMIN_NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = item.match(pathname);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium ${
                            active
                              ? "bg-[var(--surface-cream)] text-[var(--ink-primary)]"
                              : "text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]/60"
                          }`}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.8} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#0b0c0b] text-xs font-semibold text-white dark:bg-white dark:text-[#0b0c0b]"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={2} />
                    <span>Sign out</span>
                  </button>
                </form>
              </motion.div>
            </div>
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
