import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export const DB_BACKUPS_BUCKET = "db-backups";

export type BackupType = "full" | "differential";
export type RequestedBackupType = "auto" | BackupType;

export interface BackupTableSpec {
  name: string;
  diffColumn: string;
}

export const WORKSLOP_BACKUP_TABLES: ReadonlyArray<BackupTableSpec> = [
  { name: "early_access_signups", diffColumn: "created_at" },
  { name: "profiles", diffColumn: "updated_at" },
  { name: "profile_experiences", diffColumn: "updated_at" },
  { name: "applications", diffColumn: "updated_at" },
  { name: "application_activities", diffColumn: "created_at" },
  { name: "resumes", diffColumn: "updated_at" },
  { name: "job_sources", diffColumn: "created_at" },
  { name: "job_listings", diffColumn: "last_seen_at" },
  { name: "saved_jobs", diffColumn: "created_at" },
  { name: "ai_tailoring_sessions", diffColumn: "created_at" },
  { name: "feedback_submissions", diffColumn: "created_at" },
];

export interface DbBackupRecord {
  id: string;
  backup_type: BackupType;
  period_month: string;
  base_backup_id: string | null;
  storage_path: string;
  file_size_bytes: number;
  row_count: number;
  table_counts: Record<string, number>;
  checksum_sha256: string;
  status: "completed" | "failed";
  trigger_source: "cron" | "manual";
  triggered_by: string | null;
  error_message: string | null;
  last_downloaded_at: string | null;
  last_downloaded_by: string | null;
  download_count: number;
  created_at: string;
}

/** Returns YYYY-MM in Asia/Manila (PHT, UTC+8). */
export function getManilaMonthStamp(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

/** Returns day of month (1..31) in Asia/Manila (PHT, UTC+8). */
export function getManilaDayOfMonth(date: Date = new Date()): number {
  const dayStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    day: "numeric",
  }).format(date);
  const parsed = Number.parseInt(dayStr, 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

/** Day 1 of each month = Full backup; Days 2..31 = Differential backup. */
export function resolveScheduledBackupType(date: Date = new Date()): BackupType {
  return getManilaDayOfMonth(date) === 1 ? "full" : "differential";
}

async function fetchTableRows(
  table: BackupTableSpec,
  sinceIso: string | null
): Promise<Record<string, unknown>[]> {
  const supabase = createAdminClient();
  const pageSize = 1000;
  const allRows: Record<string, unknown>[] = [];
  let offset = 0;

  while (true) {
    let query = supabase
      .from(table.name)
      .select("*")
      .range(offset, offset + pageSize - 1);

    if (sinceIso) {
      query = query.gte(table.diffColumn, sinceIso);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed reading table ${table.name}: ${error.message}`);
    }

    const rows = (data ?? []) as Record<string, unknown>[];
    allRows.push(...rows);

    if (rows.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return allRows;
}

export interface RunDatabaseBackupOptions {
  requestedType?: RequestedBackupType;
  triggerSource?: "cron" | "manual";
  triggeredBy?: string | null;
  now?: Date;
}

export interface RunDatabaseBackupResult {
  ok: boolean;
  backup?: DbBackupRecord;
  promotedToFull?: boolean;
  error?: string;
}

export async function runDatabaseBackup(
  options: RunDatabaseBackupOptions = {}
): Promise<RunDatabaseBackupResult> {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const periodMonth = getManilaMonthStamp(now);
  const triggerSource = options.triggerSource ?? "manual";
  const triggeredBy = options.triggeredBy ?? null;
  const requestedType = options.requestedType ?? "auto";

  const supabase = createAdminClient();

  let effectiveType: BackupType =
    requestedType === "auto" ? resolveScheduledBackupType(now) : requestedType;
  let baseBackupId: string | null = null;
  let baseBackupCreatedAt: string | null = null;
  let promotedToFull = false;

  if (effectiveType === "differential") {
    const { data: baseFull } = await supabase
      .from("db_backups")
      .select("id, created_at")
      .eq("period_month", periodMonth)
      .eq("backup_type", "full")
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!baseFull) {
      // Auto-promote to full backup if no monthly baseline exists yet.
      effectiveType = "full";
      promotedToFull = true;
    } else {
      baseBackupId = baseFull.id as string;
      baseBackupCreatedAt = baseFull.created_at as string;
    }
  }

  const timestampSlug = nowIso.replace(/[:.]/g, "-");
  const storagePath = `${periodMonth}/${effectiveType}-${timestampSlug}.json.gz`;

  try {
    const tablesPayload: Record<string, Record<string, unknown>[]> = {};
    const tableCounts: Record<string, number> = {};
    let totalRowCount = 0;

    for (const table of WORKSLOP_BACKUP_TABLES) {
      const rows = await fetchTableRows(
        table,
        effectiveType === "differential" ? baseBackupCreatedAt : null
      );
      tablesPayload[table.name] = rows;
      tableCounts[table.name] = rows.length;
      totalRowCount += rows.length;
    }

    const envelope = {
      format: "workslop-db-backup-v1",
      backupType: effectiveType,
      periodMonth,
      baseBackupId,
      baseBackupCreatedAt,
      generatedAt: nowIso,
      tableCounts,
      totalRowCount,
      tables: tablesPayload,
    };

    const jsonBuffer = Buffer.from(JSON.stringify(envelope), "utf8");
    const gzippedBuffer = gzipSync(jsonBuffer, { level: 9 });
    const checksum = createHash("sha256").update(gzippedBuffer).digest("hex");

    const { error: uploadError } = await supabase.storage
      .from(DB_BACKUPS_BUCKET)
      .upload(storagePath, gzippedBuffer, {
        contentType: "application/gzip",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const { data: inserted, error: insertError } = await supabase
      .from("db_backups")
      .insert({
        backup_type: effectiveType,
        period_month: periodMonth,
        base_backup_id: baseBackupId,
        storage_path: storagePath,
        file_size_bytes: gzippedBuffer.length,
        row_count: totalRowCount,
        table_counts: tableCounts,
        checksum_sha256: checksum,
        status: "completed",
        trigger_source: triggerSource,
        triggered_by: triggeredBy,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      await supabase.storage.from(DB_BACKUPS_BUCKET).remove([storagePath]);
      throw new Error(
        `Failed to record backup metadata: ${insertError?.message ?? "unknown"}`
      );
    }

    try {
      revalidatePath("/admin");
      revalidatePath("/admin/backups");
    } catch {
      // Safe outside Next.js request context.
    }

    return {
      ok: true,
      backup: inserted as DbBackupRecord,
      promotedToFull,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Database backup failed.";
    return {
      ok: false,
      error: message,
    };
  }
}

export async function listDatabaseBackups(
  limit = 60
): Promise<DbBackupRecord[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("db_backups")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as DbBackupRecord[];
}

export async function deleteDatabaseBackup(
  backupId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createAdminClient();
  const { data: existing, error: fetchError } = await supabase
    .from("db_backups")
    .select("id, storage_path")
    .eq("id", backupId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, error: "Backup record not found." };
  }

  await supabase.storage
    .from(DB_BACKUPS_BUCKET)
    .remove([existing.storage_path as string]);

  const { error: deleteError } = await supabase
    .from("db_backups")
    .delete()
    .eq("id", backupId);

  if (deleteError) {
    return { ok: false, error: "Failed to delete backup record." };
  }

  try {
    revalidatePath("/admin");
    revalidatePath("/admin/backups");
  } catch {
    // Safe outside Next.js request context.
  }

  return { ok: true };
}
