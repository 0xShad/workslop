"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckCircle,
  Prohibition,
  Search,
  ShieldCheck,
  Trash,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  deleteUserAction,
  toggleUserSuspensionAction,
} from "@/lib/admin/actions";
import type { AdminUserRow } from "@/lib/admin/users";
import { getUserInitials } from "@/lib/dashboard/readiness";

interface AdminUsersClientProps {
  initialUsers: AdminUserRow[];
}

type StatusFilter = "all" | "active" | "suspended";

function formatShortDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function AdminUsersClient({ initialUsers }: AdminUsersClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<AdminUserRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && u.isSuspended) return false;
      if (statusFilter === "suspended" && !u.isSuspended) return false;
      if (!q) return true;
      return `${u.fullName} ${u.email} ${u.university} ${u.provider}`
        .toLowerCase()
        .includes(q);
    });
  }, [users, query, statusFilter]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }

  function handleToggleSuspend(target: AdminUserRow) {
    setError(null);
    setBusyUserId(target.id);
    const nextSuspend = !target.isSuspended;

    startTransition(async () => {
      const result = await toggleUserSuspensionAction({
        userId: target.id,
        suspend: nextSuspend,
      });
      setBusyUserId(null);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, isSuspended: nextSuspend } : u
        )
      );
      showToast(result.message);
      router.refresh();
    });
  }

  function handleConfirmDelete() {
    if (!confirmDeleteUser) return;
    const target = confirmDeleteUser;
    setError(null);
    setBusyUserId(target.id);

    startTransition(async () => {
      const result = await deleteUserAction({ userId: target.id });
      setBusyUserId(null);
      setConfirmDeleteUser(null);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      showToast(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6 pt-1">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Account Governance
          </p>
          <h1 className="text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[38px]">
            User management
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Search users, review activity, suspend abusive accounts, or
            permanently remove accounts.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 self-start rounded-full bg-[var(--surface-cream)] px-4 py-2 text-xs font-medium text-[var(--ink-muted)] sm:self-auto">
          <span>
            <strong className="font-mono font-semibold text-[var(--ink-primary)]">
              {filtered.length}
            </strong>{" "}
            shown
          </span>
          <span className="h-3 w-px bg-[var(--border-hairline)]" />
          <span>
            <strong className="font-mono font-semibold text-[var(--ink-primary)]">
              {users.filter((u) => u.isSuspended).length}
            </strong>{" "}
            suspended
          </span>
        </div>
      </div>

      {/* Search + Status Filter Bar */}
      <div className="flex flex-col gap-3 rounded-[22px] bg-[var(--surface-cream)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={2}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, or university…"
            className="h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] pl-10 pr-9 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          ) : null}
        </div>

        <div className="inline-flex rounded-full bg-[var(--surface-elevated)] p-1">
          {(["all", "active", "suspended"] as const).map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  active
                    ? "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-[18px] border border-[#fecdd3] bg-[#fff1f2] px-4 py-3 text-xs font-medium text-[#be123c]"
        >
          <div className="flex items-center gap-2">
            <WarningTriangle className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded-full p-1 hover:bg-black/5"
          >
            <Xmark className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      ) : null}

      {/* Users Table */}
      <div className="overflow-hidden rounded-[22px] bg-[var(--surface-cream)] p-2">
        <div className="overflow-x-auto rounded-[16px] bg-[var(--surface-elevated)]">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                <th className="px-4 py-3.5">User</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Auth</th>
                <th className="px-4 py-3.5">Activity</th>
                <th className="px-4 py-3.5">Joined / Last sign-in</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]"
                  >
                    No users match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const busy = busyUserId === user.id;
                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-[var(--surface-cream)]/45"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            src={user.avatarUrl}
                            alt={user.fullName}
                            initials={getUserInitials(
                              user.fullName,
                              user.email
                            )}
                            className="h-9 w-9"
                            textClassName="text-xs font-semibold"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-semibold text-[var(--ink-primary)]">
                                {user.fullName}
                              </span>
                              {user.isAdmin ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0b0c0b] px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-[#0b0c0b]">
                                  <ShieldCheck
                                    className="h-2.5 w-2.5"
                                    strokeWidth={2.2}
                                  />
                                  Admin
                                </span>
                              ) : null}
                            </div>
                            <p className="truncate text-[11px] text-[var(--ink-muted)]">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1">
                          {user.isSuspended ? (
                            <span className="inline-flex w-fit items-center rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-semibold text-[#b91c1c]">
                              Suspended
                            </span>
                          ) : (
                            <span className="inline-flex w-fit items-center rounded-full bg-[#dff3e7] px-2.5 py-0.5 text-[11px] font-semibold text-[#17643a]">
                              Active
                            </span>
                          )}
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {user.onboardingCompleted
                              ? "Onboarded"
                              : "Pending onboarding"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-[var(--surface-cream)] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[var(--ink-secondary)]">
                          {user.provider}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                        <div>{user.applicationsCount} apps</div>
                        <div className="text-[var(--ink-muted)]">
                          {user.resumesCount} resumes
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                        <div>{formatShortDate(user.createdAt)}</div>
                        <div className="text-[var(--ink-muted)]">
                          Last: {formatShortDate(user.lastSignInAt)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        {user.isAdmin ? (
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            Protected
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleSuspend(user)}
                              className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-2.5 text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)] disabled:opacity-50"
                            >
                              <Prohibition
                                className="h-3.5 w-3.5"
                                strokeWidth={2}
                              />
                              <span>
                                {user.isSuspended ? "Restore" : "Suspend"}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteUser(user)}
                              aria-label={`Delete ${user.email}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#fecdd3] bg-[#fff1f2] text-[#be123c] transition-colors hover:bg-[#ffe4e6] disabled:opacity-50"
                            >
                              <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteUser ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDeleteUser(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Confirm user deletion"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              transition={{ type: "spring", bounce: 0, duration: 0.28 }}
              className="relative z-10 w-full max-w-md rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 shadow-xl"
            >
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Delete user account?
              </h2>
              <p className="mt-2 text-sm text-[var(--ink-muted)]">
                This will permanently delete{" "}
                <strong className="text-[var(--ink-primary)]">
                  {confirmDeleteUser.email}
                </strong>{" "}
                and cascade-remove their profile, applications, resumes, and
                saved jobs. This action cannot be undone.
              </p>

              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteUser(null)}
                  className="inline-flex h-10 items-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyUserId === confirmDeleteUser.id}
                  onClick={handleConfirmDelete}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-[#be123c] px-4 text-xs font-semibold text-white hover:bg-[#9f1239] disabled:opacity-60"
                >
                  <Trash className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>
                    {busyUserId === confirmDeleteUser.id
                      ? "Deleting…"
                      : "Delete permanently"}
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}

        {toast ? (
          <motion.div
            key="admin-users-toast"
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-inverse)] shadow-lg"
          >
            <CheckCircle className="h-4 w-4 text-[#4cd07d]" strokeWidth={2.2} />
            <span>{toast}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
