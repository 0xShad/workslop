import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import {
  SidebarUserBadge,
  SidebarUserBadgeSkeleton,
} from "@/components/app-shell/sidebar-user-badge";

function AppShellFallback({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--surface-cream)] text-[var(--ink-primary)] md:flex">
      <div className="hidden md:flex md:h-screen md:w-64 md:shrink-0 md:border-r md:border-[var(--border-hairline)] md:bg-[var(--surface-elevated)]" />
      <main className="min-w-0 flex-1 overflow-x-clip">
        <div className="app-main-container mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback>{children}</AppShellFallback>}>
      <AppShell
        userBadge={
          <Suspense fallback={<SidebarUserBadgeSkeleton />}>
            <SidebarUserBadge />
          </Suspense>
        }
      >
        {children}
      </AppShell>
    </Suspense>
  );
}
