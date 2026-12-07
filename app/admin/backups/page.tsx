import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminBackupsClient } from "@/components/admin/admin-backups-client";
import { requireAdminOrRedirect } from "@/lib/admin/auth";
import { listDatabaseBackups } from "@/lib/admin/backups";

export const metadata: Metadata = {
  title: "Database Backups · workslop Admin",
  description:
    "Manage monthly full and daily differential database backups with authenticated downloads.",
};

async function AdminBackupsContent() {
  const admin = await requireAdminOrRedirect();
  const backups = await listDatabaseBackups();
  return (
    <AdminBackupsClient initialBackups={backups} adminEmail={admin.email} />
  );
}

export default function AdminBackupsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
          <div className="h-32 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
          <div className="h-96 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
        </div>
      }
    >
      <AdminBackupsContent />
    </Suspense>
  );
}
