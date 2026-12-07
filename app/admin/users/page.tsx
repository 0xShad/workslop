import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminUsersClient } from "@/components/admin/admin-users-client";
import { requireAdminOrRedirect } from "@/lib/admin/auth";
import { getAdminUsersList } from "@/lib/admin/users";

export const metadata: Metadata = {
  title: "Users · workslop Admin",
  description: "Manage registered workslop student accounts.",
};

async function AdminUsersContent() {
  await requireAdminOrRedirect();
  const users = await getAdminUsersList();
  return <AdminUsersClient initialUsers={users} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
          <div className="h-96 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}
