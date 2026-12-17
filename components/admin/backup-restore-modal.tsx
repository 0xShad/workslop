"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckCircle,
  DatabaseBackup,
  Eye,
  EyeClosed,
  Lock,
  ShieldCheck,
  Undo,
  Upload,
  WarningTriangle,
  Xmark,
} from "iconoir-react";
import type {
  RestoreExecutionResult,
  RestoreMode,
  RestorePreviewResult,
} from "@/lib/admin/backup-restore";
import type { BackupTableName, DbBackupRecord } from "@/lib/admin/backups";

export type RestoreModalSource =
  | { kind: "stored"; backup: DbBackupRecord }
  | { kind: "upload" };

interface BackupRestoreModalProps {
  source: RestoreModalSource | null;
  adminEmail: string;
  onClose: () => void;
  onRestored: (result: RestoreExecutionResult) => void;
}

function expandWithParents(
  tables: BackupTableName[],
  previewTables: NonNullable<RestorePreviewResult["tables"]>
): BackupTableName[] {
  const map = new Map(previewTables.map((t) => [t.name, t.dependsOn]));
  const set = new Set<BackupTableName>(tables);

  const addParents = (name: BackupTableName) => {
    for (const parent of map.get(name) ?? []) {
      if (!set.has(parent)) {
        set.add(parent);
        addParents(parent);
      }
    }
  };

  for (const t of Array.from(set)) {
    addParents(t);
  }

  return previewTables.map((t) => t.name).filter((name) => set.has(name));
}

function isRequiredParent(
  tableName: BackupTableName,
  selected: Set<BackupTableName>,
  previewTables: NonNullable<RestorePreviewResult["tables"]>
): boolean {
  for (const t of previewTables) {
    if (selected.has(t.name) && t.dependsOn.includes(tableName)) {
      return true;
    }
  }
  return false;
}

export function BackupRestoreModal({
  source,
  adminEmail,
  onClose,
  onRestored,
}: BackupRestoreModalProps) {
  const modalKey =
    source?.kind === "stored"
      ? `stored-${source.backup.id}`
      : source?.kind === "upload"
        ? "upload"
        : "closed";

  return (
    <AnimatePresence>
      {source ? (
        <BackupRestoreModalContent
          key={modalKey}
          source={source}
          adminEmail={adminEmail}
          onClose={onClose}
          onRestored={onRestored}
        />
      ) : null}
    </AnimatePresence>
  );
}

interface BackupRestoreModalContentProps {
  source: RestoreModalSource;
  adminEmail: string;
  onClose: () => void;
  onRestored: (result: RestoreExecutionResult) => void;
}

function BackupRestoreModalContent({
  source,
  adminEmail,
  onClose,
  onRestored,
}: BackupRestoreModalContentProps) {
  const prefersReducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<RestorePreviewResult | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(
    source.kind === "stored"
  );
  const [selectedTables, setSelectedTables] = useState<BackupTableName[]>([]);
  const [restoreStorageFiles, setRestoreStorageFiles] = useState(true);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>("merge");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [result, setResult] = useState<RestoreExecutionResult | null>(null);

  useEffect(() => {
    if (source.kind !== "stored") {
      return;
    }

    let cancelled = false;
    fetch(`/api/admin/backups/${source.backup.id}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "preview" }),
    })
      .then(async (res) => {
        const data = (await res.json()) as RestorePreviewResult;
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setError(data.error ?? "Failed to inspect backup archive.");
          return;
        }
        setPreview(data);
        setSelectedTables((data.tables ?? []).map((t) => t.name));
        setRestoreStorageFiles((data.storageFileCount ?? 0) > 0);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network error while inspecting backup archive.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  async function handleFileSelected(file: File | null) {
    setSelectedFile(file);
    setPreview(null);
    setError(null);
    setResult(null);
    if (!file) return;

    setIsLoadingPreview(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("action", "preview");

      const res = await fetch("/api/admin/backups/import", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as RestorePreviewResult;

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not read backup file.");
        return;
      }

      setPreview(data);
      setSelectedTables((data.tables ?? []).map((t) => t.name));
      setRestoreStorageFiles((data.storageFileCount ?? 0) > 0);
    } catch {
      setError("Network error while analyzing uploaded backup file.");
    } finally {
      setIsLoadingPreview(false);
    }
  }

  function handleToggleTable(tableName: BackupTableName) {
    if (!preview?.tables) return;
    const currentSet = new Set(selectedTables);

    if (currentSet.has(tableName)) {
      if (isRequiredParent(tableName, currentSet, preview.tables)) {
        return;
      }
      currentSet.delete(tableName);
      setSelectedTables(
        preview.tables.map((t) => t.name).filter((n) => currentSet.has(n))
      );
    } else {
      currentSet.add(tableName);
      setSelectedTables(
        expandWithParents(Array.from(currentSet), preview.tables)
      );
    }
  }

  async function handleExecuteRestore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!source || !preview?.ok) return;

    if (selectedTables.length === 0) {
      setError("Select at least one table to restore.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your admin password to continue.");
      return;
    }

    if (restoreMode === "replace" && confirmText.trim() !== "RESTORE") {
      setError('Type "RESTORE" to confirm Exact Rollback mode.');
      return;
    }

    setError(null);
    setIsRestoring(true);

    try {
      let res: Response;
      if (source.kind === "stored") {
        res = await fetch(`/api/admin/backups/${source.backup.id}/restore`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "restore",
            password,
            mode: restoreMode,
            confirmText: restoreMode === "replace" ? confirmText : undefined,
            selectedTables,
            restoreStorageFiles,
          }),
        });
      } else {
        if (!selectedFile) {
          setError("Please select a backup file first.");
          return;
        }
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("action", "restore");
        formData.append("password", password);
        formData.append("mode", restoreMode);
        if (restoreMode === "replace") {
          formData.append("confirmText", confirmText);
        }
        formData.append("selectedTables", JSON.stringify(selectedTables));
        formData.append("restoreStorageFiles", String(restoreStorageFiles));

        res = await fetch("/api/admin/backups/import", {
          method: "POST",
          body: formData,
        });
      }

      const data = (await res.json()) as RestoreExecutionResult;
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Database restore failed.");
        return;
      }

      setResult(data);
      setPassword("");
      setConfirmText("");
      onRestored(data);
    } catch {
      setError("Network error while executing database restore.");
    } finally {
      setIsRestoring(false);
    }
  }

  const selectedSet = new Set(selectedTables);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isRestoring) onClose();
            }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={
              source.kind === "stored"
                ? "Restore database backup"
                : "Import database backup file"
            }
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-6 shadow-xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--surface-cream)] text-[var(--ink-primary)]">
                  {source.kind === "stored" ? (
                    <Undo className="h-5 w-5" strokeWidth={2} />
                  ) : (
                    <Upload className="h-5 w-5" strokeWidth={2} />
                  )}
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                    {source.kind === "stored"
                      ? "Restore database backup"
                      : "Import backup file"}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Dry-run preview + automatic pre-restore safety backup before
                    any data is modified.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isRestoring}
                onClick={onClose}
                aria-label="Close restore modal"
                className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-cream)]"
              >
                <Xmark className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            {/* Result Summary State */}
            {result?.ok ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-[18px] border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-xs text-[#166534]">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                    <span>
                      Database{" "}
                      {result.mode === "replace"
                        ? "Exact Rollback"
                        : "Merge Restore"}{" "}
                      completed
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div className="rounded-xl bg-white/80 p-2.5">
                      <p className="font-mono text-base font-bold text-[#14532d]">
                        {(result.totalRowsRestored ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-[#15803d]">Rows restored</p>
                    </div>
                    <div className="rounded-xl bg-white/80 p-2.5">
                      <p className="font-mono text-base font-bold text-[#14532d]">
                        {(result.storageFilesRestored ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-[#15803d]">
                        User files restored
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/80 p-2.5">
                      <p className="font-mono text-base font-bold text-[#14532d]">
                        {(result.totalOrphanedSkipped ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-[#15803d]">
                        Orphaned rows skipped
                      </p>
                    </div>
                  </div>
                  {result.safetyBackupId ? (
                    <p className="mt-3 font-mono text-[11px] text-[#166534]">
                      Pre-restore safety backup saved: {result.safetyBackupId}
                    </p>
                  ) : null}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-10 items-center rounded-[12px] bg-[var(--ink-primary)] px-5 text-xs font-semibold text-[var(--ink-inverse)]"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* File Picker for Upload Mode */}
                {source.kind === "upload" ? (
                  <div className="rounded-[16px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-cream)] p-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".gz,.json,.json.gz,application/gzip,application/json"
                      onChange={(e) =>
                        handleFileSelected(e.target.files?.[0] ?? null)
                      }
                      className="hidden"
                    />
                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">
                          {selectedFile
                            ? selectedFile.name
                            : "Select a workslop backup archive"}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          Accepts <code className="font-mono">.json.gz</code> or{" "}
                          <code className="font-mono">.json</code> (v1 & v2
                          formats, up to 50 MB).
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isLoadingPreview || isRestoring}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--ink-primary)] px-3.5 text-xs font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90 disabled:opacity-55"
                      >
                        <Upload className="h-3.5 w-3.5" strokeWidth={2.2} />
                        <span>{selectedFile ? "Change file" : "Choose file"}</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Error Alert */}
                {error ? (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-medium text-[#be123c]"
                  >
                    <WarningTriangle
                      className="h-4 w-4 shrink-0"
                      strokeWidth={2}
                    />
                    <span>{error}</span>
                  </div>
                ) : null}

                {/* Loading Preview */}
                {isLoadingPreview ? (
                  <div className="rounded-[16px] bg-[var(--surface-cream)] p-6 text-center text-xs text-[var(--ink-muted)]">
                    Inspecting backup archive, verifying checksum, and checking
                    live user references…
                  </div>
                ) : null}

                {/* Dry-Run Preview & Confirmation Form */}
                {preview?.ok && preview.tables ? (
                  <form onSubmit={handleExecuteRestore} className="space-y-4">
                    {/* Archive Summary Badges */}
                    <div className="rounded-[16px] bg-[var(--surface-cream)] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#e8e7fb] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#3b34a4]">
                            {preview.backupType}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
                            {preview.periodMonth}
                          </span>
                          <span className="rounded-full bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                            {preview.format === "workslop-db-backup-v2"
                              ? "v2"
                              : "v1"}
                          </span>
                          {preview.checksumVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#dff3e7] px-2 py-0.5 text-[10px] font-semibold text-[#17643a]">
                              <ShieldCheck className="h-3 w-3" strokeWidth={2.2} />
                              SHA-256 verified
                            </span>
                          ) : null}
                        </div>
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {(preview.totalRestorableRows ?? 0).toLocaleString()}{" "}
                          rows · {preview.storageFileCount ?? 0} user files
                        </span>
                      </div>

                      {preview.chainedBaseBackup ? (
                        <p className="mt-2 rounded-lg bg-[#e8e7fb]/70 px-2.5 py-1.5 text-[11px] font-medium text-[#3b34a4]">
                          Auto-chained with Base Full backup (
                          {preview.chainedBaseBackup.periodMonth}) so all rows
                          and deletions up to this differential are restored
                          together.
                        </p>
                      ) : null}

                      {preview.standaloneDifferentialWarning ? (
                        <p className="mt-2 rounded-lg bg-[#fef3c7] px-2.5 py-1.5 text-[11px] font-medium text-[#92400e]">
                          Standalone differential archive: its monthly Base Full
                          backup is not chained. Use{" "}
                          <strong>Merge / Upsert</strong> unless you intend to
                          apply only differential rows.
                        </p>
                      ) : null}

                      {(preview.totalOrphanedRows ?? 0) > 0 ? (
                        <p className="mt-2 rounded-lg bg-[#fef3c7] px-2.5 py-1.5 text-[11px] font-medium text-[#92400e]">
                          {preview.totalOrphanedRows} row(s) belong to users who
                          no longer exist in{" "}
                          <code className="font-mono">auth.users</code> and will
                          be skipped cleanly.
                        </p>
                      ) : null}
                    </div>

                    {/* Table Selection */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">
                          Tables to restore ({selectedTables.length}/
                          {preview.tables.length})
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTables(
                              preview.tables!.map((t) => t.name)
                            )
                          }
                          className="text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        >
                          Select all
                        </button>
                      </div>
                      <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-cream)]/60 p-2.5 sm:grid-cols-2">
                        {preview.tables.map((t) => {
                          const checked = selectedSet.has(t.name);
                          const lockedParent =
                            checked &&
                            isRequiredParent(
                              t.name,
                              selectedSet,
                              preview.tables!
                            );
                          return (
                            <label
                              key={t.name}
                              className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                                checked
                                  ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                                  : "text-[var(--ink-muted)]"
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={lockedParent || isRestoring}
                                  onChange={() => handleToggleTable(t.name)}
                                  className="h-3.5 w-3.5 accent-[var(--ink-primary)]"
                                />
                                <span className="truncate font-mono text-[11px]">
                                  {t.name}
                                </span>
                              </span>
                              <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                                {t.restorableCount}
                                {t.orphanedCount > 0
                                  ? ` (-${t.orphanedCount})`
                                  : ""}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {(preview.storageFileCount ?? 0) > 0 ? (
                        <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)]/60 px-3 py-2 text-xs">
                          <span className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                            <input
                              type="checkbox"
                              checked={restoreStorageFiles}
                              disabled={isRestoring}
                              onChange={(e) =>
                                setRestoreStorageFiles(e.target.checked)
                              }
                              className="h-3.5 w-3.5 accent-[var(--ink-primary)]"
                            />
                            <span>
                              Restore user uploaded files (resumes, avatars,
                              attachments)
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {preview.storageFileCount} files
                          </span>
                        </label>
                      ) : null}
                    </div>

                    {/* Restore Mode */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[var(--ink-primary)]">
                        Restore mode
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={() => setRestoreMode("merge")}
                          className={`rounded-[14px] border p-3 text-left transition-colors ${
                            restoreMode === "merge"
                              ? "border-[var(--ink-primary)] bg-[var(--surface-cream)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-cream)]/50"
                          }`}
                        >
                          <p className="text-xs font-semibold text-[var(--ink-primary)]">
                            Merge / Upsert (Recommended)
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            Restores missing & updated rows without deleting
                            newer records.
                          </p>
                        </button>

                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={() => setRestoreMode("replace")}
                          className={`rounded-[14px] border p-3 text-left transition-colors ${
                            restoreMode === "replace"
                              ? "border-[#be123c] bg-[#fff1f2]"
                              : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-cream)]/50"
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#be123c]">
                            Exact Rollback / Replace
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            Clears selected tables and restores the exact
                            snapshot state.
                          </p>
                        </button>
                      </div>
                      <p className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                        <DatabaseBackup className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          An automatic Full safety backup is created before
                          writing any changes.
                        </span>
                      </p>
                    </div>

                    {/* Step-Up Password + Optional RESTORE Confirmation */}
                    <div className="space-y-3 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-cream)]/50 p-3.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                        <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Verify admin identity ({adminEmail})</span>
                      </div>

                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your admin password"
                          className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] pl-3.5 pr-10 text-sm text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        >
                          {showPassword ? (
                            <EyeClosed className="h-4 w-4" strokeWidth={1.8} />
                          ) : (
                            <Eye className="h-4 w-4" strokeWidth={1.8} />
                          )}
                        </button>
                      </div>

                      {restoreMode === "replace" ? (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#be123c]">
                            Type <code className="font-mono">RESTORE</code> to
                            confirm Exact Rollback
                          </label>
                          <input
                            type="text"
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            placeholder="RESTORE"
                            className="h-10 w-full rounded-xl border border-[#fecdd3] bg-white px-3.5 font-mono text-xs text-[#be123c] focus:border-[#be123c] focus:outline-none"
                          />
                        </div>
                      ) : null}
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isRestoring}
                        onClick={onClose}
                        className="inline-flex h-10 items-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-cream)] px-4 text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isRestoring || selectedTables.length === 0}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-[12px] px-4 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-55 ${
                          restoreMode === "replace"
                            ? "bg-[#be123c] text-white"
                            : "bg-[var(--ink-primary)] text-[var(--ink-inverse)]"
                        }`}
                      >
                        <Undo className="h-3.5 w-3.5" strokeWidth={2.2} />
                        <span>
                          {isRestoring
                            ? "Creating safety backup & restoring…"
                            : restoreMode === "replace"
                              ? "Run Exact Rollback"
                              : "Restore & Merge"}
                        </span>
                      </button>
                    </div>
                  </form>
                ) : null}
              </div>
            )}
          </motion.div>
        </div>
  );
}
