import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export const DB_BACKUPS_BUCKET = "db-backups";
export const BACKUP_FORMAT_V1 = "workslop-db-backup-v1" as const;
export const BACKUP_FORMAT_V2 = "workslop-db-backup-v2" as const;
export const MAX_STORAGE_BACKUP_BYTES = 25 * 1024 * 1024; // 25 MB raw cap per archive

export type BackupType = "full" | "differential";
export type RequestedBackupType = "auto" | BackupType;

export const WORKSLOP_USER_STORAGE_BUCKETS = [
  "resumes",
  "avatars",
  "feedback-attachments",
] as const;

export type UserStorageBucket = (typeof WORKSLOP_USER_STORAGE_BUCKETS)[number];

export type BackupTableName =
  | "early_access_signups"
  | "profiles"
  | "profile_experiences"
  | "applications"
  | "application_activities"
  | "resumes"
  | "job_sources"
  | "job_listings"
  | "saved_jobs"
  | "ai_tailoring_sessions"
  | "feedback_submissions";

export interface BackupTableSpec {
  name: BackupTableName;
  primaryKey: readonly string[];
  diffColumn: string;
  /** Column that references auth.users(id), or null if table has no auth FK. */
  authUserColumn: string | null;
  /** Parent tables that must be restored before this table. */
  dependsOn: readonly BackupTableName[];
}

/**
 * Ordered parent-before-child so restores satisfy all foreign key constraints.
 */
export const WORKSLOP_BACKUP_TABLES: ReadonlyArray<BackupTableSpec> = [
  {
    name: "early_access_signups",
    primaryKey: ["id"],
    diffColumn: "created_at",
    authUserColumn: null,
    dependsOn: [],
  },
  {
    name: "profiles",
    primaryKey: ["id"],
    diffColumn: "updated_at",
    authUserColumn: "id",
    dependsOn: [],
  },
  {
    name: "profile_experiences",
    primaryKey: ["id"],
    diffColumn: "updated_at",
    authUserColumn: "user_id",
    dependsOn: [],
  },
  {
    name: "applications",
    primaryKey: ["id"],
    diffColumn: "updated_at",
    authUserColumn: "user_id",
    dependsOn: [],
  },
  {
    name: "application_activities",
    primaryKey: ["id"],
    diffColumn: "created_at",
    authUserColumn: "user_id",
    dependsOn: ["applications"],
  },
  {
    name: "resumes",
    primaryKey: ["id"],
    diffColumn: "updated_at",
    authUserColumn: "user_id",
    dependsOn: [],
  },
  {
    name: "job_sources",
    primaryKey: ["id"],
    diffColumn: "created_at",
    authUserColumn: null,
    dependsOn: [],
  },
  {
    name: "job_listings",
    primaryKey: ["id"],
    diffColumn: "last_seen_at",
    authUserColumn: null,
    dependsOn: ["job_sources"],
  },
  {
    name: "saved_jobs",
    primaryKey: ["user_id", "job_id"],
    diffColumn: "created_at",
    authUserColumn: "user_id",
    dependsOn: ["job_listings"],
  },
  {
    name: "ai_tailoring_sessions",
    primaryKey: ["id"],
    diffColumn: "created_at",
    authUserColumn: "user_id",
    dependsOn: ["resumes", "job_listings"],
  },
  {
    name: "feedback_submissions",
    primaryKey: ["id"],
    diffColumn: "created_at",
    authUserColumn: "user_id",
    dependsOn: [],
  },
];

export const BACKUP_TABLE_MAP: ReadonlyMap<BackupTableName, BackupTableSpec> =
  new Map(WORKSLOP_BACKUP_TABLES.map((spec) => [spec.name, spec]));

export interface BackupStorageFile {
  bucket: UserStorageBucket;
  path: string;
  contentType: string;
  sizeBytes: number;
  updatedAt: string | null;
  dataBase64: string;
}

export interface BackupAuthUserSummary {
  id: string;
  email: string | null;
  user_metadata: Record<string, unknown>;
  created_at: string | null;
  last_sign_in_at: string | null;
}

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT_V1 | typeof BACKUP_FORMAT_V2;
  backupType: BackupType;
  periodMonth: string;
  baseBackupId: string | null;
  baseBackupCreatedAt: string | null;
  generatedAt: string;
  tableCounts: Record<string, number>;
  totalRowCount: number;
  tables: Record<string, Record<string, unknown>[]>;
  deletedIds?: Record<string, string[]>;
  storageFiles?: BackupStorageFile[];
  deletedStoragePaths?: Record<string, string[]>;
  skippedStorageFiles?: Array<{ bucket: string; path: string; reason: string }>;
  authUsers?: BackupAuthUserSummary[];
}

export interface DbBackupRecord {
  id: string;
  backup_type: BackupType;
  period_month: string;
  base_backup_id: string | null;
  storage_path: string;
  file_size_bytes: number;
  row_count: number;
  storage_file_count?: number;
  table_counts: Record<string, number>;
  checksum_sha256: string;
  status: "completed" | "failed";
  trigger_source: "cron" | "manual";
  triggered_by: string | null;
  error_message: string | null;
  last_downloaded_at: string | null;
  last_downloaded_by: string | null;
  download_count: number;
  last_restored_at?: string | null;
  last_restored_by?: string | null;
  restore_count?: number;
  created_at: string;
}

/** Serializes a row's primary key (supports single `id` and composite keys like `saved_jobs`). */
export function getRowPrimaryKey(
  spec: Pick<BackupTableSpec, "primaryKey">,
  row: Record<string, unknown>
): string {
  return spec.primaryKey.map((col) => String(row[col] ?? "")).join("::");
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

async function fetchTablePrimaryKeys(
  table: BackupTableSpec
): Promise<Set<string>> {
  const supabase = createAdminClient();
  const pageSize = 1000;
  const keys = new Set<string>();
  const selectCols = table.primaryKey.join(",");
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from(table.name)
      .select(selectCols)
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(
        `Failed reading primary keys for ${table.name}: ${error.message}`
      );
    }

    const rows = (data ?? []) as unknown as Record<string, unknown>[];
    for (const row of rows) {
      keys.add(getRowPrimaryKey(table, row));
    }

    if (rows.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return keys;
}

interface ListedStorageObject {
  bucket: UserStorageBucket;
  path: string;
  contentType: string;
  sizeBytes: number;
  updatedAt: string | null;
}

async function listBucketObjectsRecursive(
  bucket: UserStorageBucket,
  prefix = ""
): Promise<ListedStorageObject[]> {
  const supabase = createAdminClient();
  const results: ListedStorageObject[] = [];
  const limit = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(prefix, { limit, offset });

    if (error || !data || data.length === 0) {
      break;
    }

    for (const entry of data) {
      if (!entry.name || entry.name === ".emptyFolderPlaceholder") {
        continue;
      }
      const fullPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      // Supabase returns folders with id === null
      if (entry.id === null) {
        const nested = await listBucketObjectsRecursive(bucket, fullPath);
        results.push(...nested);
      } else {
        const metadata = (entry.metadata ?? {}) as Record<string, unknown>;
        const sizeBytes =
          typeof metadata.size === "number" ? metadata.size : 0;
        const contentType =
          typeof metadata.mimetype === "string"
            ? metadata.mimetype
            : "application/octet-stream";
        results.push({
          bucket,
          path: fullPath,
          contentType,
          sizeBytes,
          updatedAt: entry.updated_at ?? entry.created_at ?? null,
        });
      }
    }

    if (data.length < limit) {
      break;
    }
    offset += limit;
  }

  return results;
}

async function collectUserStorageFiles(options: {
  sinceIso: string | null;
  baseStorageFiles: BackupStorageFile[] | null;
}): Promise<{
  files: BackupStorageFile[];
  deletedStoragePaths: Record<string, string[]>;
  skippedStorageFiles: Array<{ bucket: string; path: string; reason: string }>;
}> {
  const supabase = createAdminClient();
  const files: BackupStorageFile[] = [];
  const deletedStoragePaths: Record<string, string[]> = {};
  const skippedStorageFiles: Array<{
    bucket: string;
    path: string;
    reason: string;
  }> = [];

  const basePathSetByBucket = new Map<string, Set<string>>();
  if (options.baseStorageFiles) {
    for (const baseFile of options.baseStorageFiles) {
      const set = basePathSetByBucket.get(baseFile.bucket) ?? new Set<string>();
      set.add(baseFile.path);
      basePathSetByBucket.set(baseFile.bucket, set);
    }
  }

  let accumulatedBytes = 0;

  for (const bucket of WORKSLOP_USER_STORAGE_BUCKETS) {
    let listed: ListedStorageObject[] = [];
    try {
      listed = await listBucketObjectsRecursive(bucket);
    } catch {
      continue;
    }

    const currentPaths = new Set(listed.map((obj) => obj.path));
    if (options.sinceIso && basePathSetByBucket.has(bucket)) {
      const removed: string[] = [];
      for (const prevPath of basePathSetByBucket.get(bucket)!) {
        if (!currentPaths.has(prevPath)) {
          removed.push(prevPath);
        }
      }
      if (removed.length > 0) {
        deletedStoragePaths[bucket] = removed;
      }
    }

    for (const obj of listed) {
      if (options.sinceIso) {
        const isNewFile = !basePathSetByBucket.get(bucket)?.has(obj.path);
        const isUpdatedSinceBase =
          obj.updatedAt !== null && obj.updatedAt >= options.sinceIso;
        if (!isNewFile && !isUpdatedSinceBase) {
          continue;
        }
      }

      if (
        obj.sizeBytes > 0 &&
        accumulatedBytes + obj.sizeBytes > MAX_STORAGE_BACKUP_BYTES
      ) {
        skippedStorageFiles.push({
          bucket,
          path: obj.path,
          reason: "Exceeded 25 MB per-archive storage budget",
        });
        continue;
      }

      const { data: blob, error } = await supabase.storage
        .from(bucket)
        .download(obj.path);

      if (error || !blob) {
        skippedStorageFiles.push({
          bucket,
          path: obj.path,
          reason: error?.message ?? "Download failed",
        });
        continue;
      }

      const buffer = Buffer.from(await blob.arrayBuffer());
      if (accumulatedBytes + buffer.length > MAX_STORAGE_BACKUP_BYTES) {
        skippedStorageFiles.push({
          bucket,
          path: obj.path,
          reason: "Exceeded 25 MB per-archive storage budget",
        });
        continue;
      }

      accumulatedBytes += buffer.length;
      files.push({
        bucket,
        path: obj.path,
        contentType: obj.contentType || blob.type || "application/octet-stream",
        sizeBytes: buffer.length,
        updatedAt: obj.updatedAt,
        dataBase64: buffer.toString("base64"),
      });
    }
  }

  return { files, deletedStoragePaths, skippedStorageFiles };
}

async function collectAuthUsersManifest(): Promise<BackupAuthUserSummary[]> {
  const supabase = createAdminClient();
  const summaries: BackupAuthUserSummary[] = [];
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error || !data?.users?.length) {
      break;
    }

    for (const user of data.users) {
      summaries.push({
        id: user.id,
        email: user.email ?? null,
        user_metadata: (user.user_metadata ?? {}) as Record<string, unknown>,
        created_at: user.created_at ?? null,
        last_sign_in_at: user.last_sign_in_at ?? null,
      });
    }

    if (data.users.length < perPage) {
      break;
    }
    page += 1;
  }

  return summaries;
}

async function loadStoredEnvelope(
  storagePath: string
): Promise<BackupEnvelope | null> {
  const supabase = createAdminClient();
  const { data: blob, error } = await supabase.storage
    .from(DB_BACKUPS_BUCKET)
    .download(storagePath);

  if (error || !blob) {
    return null;
  }

  try {
    const raw = Buffer.from(await blob.arrayBuffer());
    const isGzip = raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b;
    const jsonText = (isGzip ? gunzipSync(raw) : raw).toString("utf8");
    return JSON.parse(jsonText) as BackupEnvelope;
  } catch {
    return null;
  }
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
  let baseEnvelope: BackupEnvelope | null = null;
  let promotedToFull = false;

  if (effectiveType === "differential") {
    const { data: baseFull } = await supabase
      .from("db_backups")
      .select("id, created_at, storage_path")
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
      baseEnvelope = await loadStoredEnvelope(baseFull.storage_path as string);
    }
  }

  const timestampSlug = nowIso.replace(/[:.]/g, "-");
  const storagePath = `${periodMonth}/${effectiveType}-${timestampSlug}.json.gz`;

  try {
    const tablesPayload: Record<string, Record<string, unknown>[]> = {};
    const tableCounts: Record<string, number> = {};
    const deletedIds: Record<string, string[]> = {};
    let totalRowCount = 0;

    for (const table of WORKSLOP_BACKUP_TABLES) {
      const rows = await fetchTableRows(
        table,
        effectiveType === "differential" ? baseBackupCreatedAt : null
      );
      tablesPayload[table.name] = rows;
      tableCounts[table.name] = rows.length;
      totalRowCount += rows.length;

      // Record tombstones for differential backups by diffing live PKs vs Base Full
      if (effectiveType === "differential" && baseEnvelope?.tables?.[table.name]) {
        const currentKeys = await fetchTablePrimaryKeys(table);
        const removedKeys: string[] = [];
        for (const baseRow of baseEnvelope.tables[table.name] ?? []) {
          const pk = getRowPrimaryKey(table, baseRow);
          if (pk && !currentKeys.has(pk)) {
            removedKeys.push(pk);
          }
        }
        if (removedKeys.length > 0) {
          deletedIds[table.name] = removedKeys;
        }
      }
    }

    const { files: storageFiles, deletedStoragePaths, skippedStorageFiles } =
      await collectUserStorageFiles({
        sinceIso: effectiveType === "differential" ? baseBackupCreatedAt : null,
        baseStorageFiles: baseEnvelope?.storageFiles ?? null,
      });

    const authUsers = await collectAuthUsersManifest();

    const envelope: BackupEnvelope = {
      format: BACKUP_FORMAT_V2,
      backupType: effectiveType,
      periodMonth,
      baseBackupId,
      baseBackupCreatedAt,
      generatedAt: nowIso,
      tableCounts,
      totalRowCount,
      tables: tablesPayload,
      ...(Object.keys(deletedIds).length > 0 ? { deletedIds } : {}),
      storageFiles,
      ...(Object.keys(deletedStoragePaths).length > 0
        ? { deletedStoragePaths }
        : {}),
      ...(skippedStorageFiles.length > 0 ? { skippedStorageFiles } : {}),
      authUsers,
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

    const baseRecordPayload = {
      backup_type: effectiveType,
      period_month: periodMonth,
      base_backup_id: baseBackupId,
      storage_path: storagePath,
      file_size_bytes: gzippedBuffer.length,
      row_count: totalRowCount,
      table_counts: tableCounts,
      checksum_sha256: checksum,
      status: "completed" as const,
      trigger_source: triggerSource,
      triggered_by: triggeredBy,
    };

    let { data: inserted, error: insertError } = await supabase
      .from("db_backups")
      .insert({
        ...baseRecordPayload,
        storage_file_count: storageFiles.length,
      })
      .select("*")
      .single();

    // Backwards-compatible fallback if restore-audit migration hasn't run yet.
    if (insertError?.message?.includes("storage_file_count")) {
      const retry = await supabase
        .from("db_backups")
        .insert(baseRecordPayload)
        .select("*")
        .single();
      inserted = retry.data;
      insertError = retry.error;
    }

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
