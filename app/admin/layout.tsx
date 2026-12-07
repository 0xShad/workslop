import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminOrRedirect } from "@/lib/admin/auth";

function AdminShellFallback({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <div className="mx-auto flex w-full max-w-[1320px] items-start gap-8 px-4 py-4 sm:px-6 lg:gap-14 lg:px-8 lg:py-5">
        <div className="hidden h-[calc(100vh-2.5rem)] w-[216px] shrink-0 lg:block" />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

async function AdminLayoutGate({ children }: { children: ReactNode }) {
  const admin = await requireAdminOrRedirect();
  return <AdminShell admin={admin}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellFallback>{children}</AdminShellFallback>}>
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}
