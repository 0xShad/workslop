import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import {
  SidebarUserBadge,
  SidebarUserBadgeSkeleton,
} from "@/components/app-shell/sidebar-user-badge";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      userBadge={
        <Suspense fallback={<SidebarUserBadgeSkeleton />}>
          <SidebarUserBadge />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
