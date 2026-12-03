import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import { getShellUserInfo } from "@/components/app-shell/sidebar-user-badge";

function AppShellFallback({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <div className="mx-auto flex w-full max-w-[1320px] items-start gap-8 px-4 py-4 sm:px-6 lg:gap-14 lg:px-8 lg:py-5">
        <div className="hidden h-[calc(100vh-2.5rem)] w-[216px] shrink-0 lg:block" />
        <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>
      </div>
    </div>
  );
}

async function AppShellWithUser({ children }: { children: ReactNode }) {
  const userInfo = await getShellUserInfo();
  return <AppShell userInfo={userInfo}>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback>{children}</AppShellFallback>}>
      <AppShellWithUser>{children}</AppShellWithUser>
    </Suspense>
  );
}
