import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  BACKUP_FORMAT_V1,
  BACKUP_FORMAT_V2,
  BACKUP_TABLE_MAP,
  DB_BACKUPS_BUCKET,
  WORKSLOP_BACKUP_TABLES,
  WORKSLOP_USER_STORAGE_BUCKETS,
  getRowPrimaryKey,
  runDatabaseBackup,
  type BackupEnvelope,
  type BackupStorageFile,
  type BackupTableName,
  type BackupType,
  type UserStorageBucket,
} from "@/lib/admin/backups";
import { createAdminClient } from "@/lib/supabase/admin";

export type RestoreMode = "merge" | "replace";

const storageFileSchema = z.object({
  bucket: z.enum(WORKSLOP_USER_STORAGE_BUCKETS),
  path: z.string().min(1),
  contentType: z.string().default("application/octet-stream"),
  sizeBytes: z.number().int().nonnegative().default(0),
  updatedAt: z.string().nullable().optional().default(null),
  dataBase64: z.string(),
});

const authUserSummarySchema = z.object({
  id: z.string().min(1),
  email: z.string().nullable().optional().default(null),
  user_metadata: z.record(z.string(), z.unknown()).optional().default({}),
  created_at: z.string().nullable().optional().default(null),
  last_sign_in_at: z.string().nullable().optional().default(null),
});

export const backupEnvelopeSchema = z.object({
  format: z.enum([BACKUP_FORMAT_V1, BACKUP_FORMAT_V2]),
  backupType: z.enum(["full", "differential"]),
  periodMonth: z.string().min(1),
  baseBackupId: z.string().nullable().optional().default(null),
  baseBackupCreatedAt: z.string().nullable().optional().default(null),
  generatedAt: z.string().min(1),
  tableCounts: z.record(z.string(), z.number()).optional().default({}),
  totalRowCount: z.number().int().nonnegative().optional().default(0),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
  deletedIds: z.record(z.string(), z.array(z.string())).optional(),
  storageFiles: z.array(storageFileSchema).optional(),
  deletedStoragePaths: z.record(z.string(), z.array(z.string())).optional(),
  skippedStorageFiles: z
    .array(
      z.object({
        bucket: z.string(),
        path: z.string(),
        reason: z.string(),
      })
    )
    .optional(),
  authUsers: z.array(authUserSummarySchema).optional(),
});

export const VALID_BACKUP_TABLE_NAMES = WORKSLOP_BACKUP_TABLES.map(
  (t) => t.name
) as [BackupTableName, ...BackupTableName[]];

export interface ParsedBackupArchive {
  envelope: BackupEnvelope;
  sha256: string;
  sizeBytes: number;
  wasCompressed: boolean;
}

/**
 * Parses either a gzipped `.json.gz` or plain `.json` backup archive and
 * validates it against the v1/v2 backup schema.
 */
export function parseBackupArchive(bytes: Buffer): ParsedBackupArchive {
  if (!bytes || bytes.length === 0) {
    throw new Error("Backup archive is empty.");
  }

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;

  let jsonText: string;
  try {
    jsonText = (isGzip ? gunzipSync(bytes) : bytes).toString("utf8");
  } catch {
    throw new Error(
      "Could not decompress backup file. Ensure it is a valid .json.gz or .json backup."
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonText);
  } catch {
    throw new Error("Backup file does not contain valid JSON.");
  }

  const validated = backupEnvelopeSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      "Invalid workslop backup format. Expected a workslop-db-backup-v1 or v2 archive."
    );
  }

  return {
    envelope: validated.data as BackupEnvelope,
    sha256,
    sizeBytes: bytes.length,
    wasCompressed: isGzip,
  };
}

/**
 * Resolves a requested table subset into parent-before-child FK order,
 * automatically including any required parent tables.
 */
export function resolveSelectedTables(requested?: BackupTableName[]): {
  orderedTables: BackupTableName[];
  autoIncludedParents: BackupTableName[];
} {
  const initialSet = new Set<BackupTableName>(
    requested && requested.length > 0
      ? requested.filter((name) => BACKUP_TABLE_MAP.has(name))
      : WORKSLOP_BACKUP_TABLES.map((t) => t.name)
  );

  if (initialSet.size === 0) {
    for (const t of WORKSLOP_BACKUP_TABLES) {
      initialSet.add(t.name);
    }
  }

  const expanded = new Set<BackupTableName>(initialSet);
  const autoIncluded = new Set<BackupTableName>();

  const addParents = (tableName: BackupTableName) => {
    const spec = BACKUP_TABLE_MAP.get(tableName);
    if (!spec) return;
    for (const parent of spec.dependsOn) {
      if (!expanded.has(parent)) {
        expanded.add(parent);
        if (!initialSet.has(parent)) {
          autoIncluded.add(parent);
        }
        addParents(parent);
      }
    }
  };

  for (const tableName of Array.from(initialSet)) {
    addParents(tableName);
  }

  const orderedTables = WORKSLOP_BACKUP_TABLES.map((t) => t.name).filter(
    (name) => expanded.has(name)
  );

  return {
    orderedTables,
    autoIncludedParents: Array.from(autoIncluded),
  };
}

/**
 * Chains a Base Full backup with a Differential backup:
 * overlays added/updated rows, removes differential `deletedIds` tombstones,
 * and merges user Storage files.
 */
export function mergeFullAndDifferential(
  baseEnvelope: BackupEnvelope,
  diffEnvelope: BackupEnvelope
): BackupEnvelope {
  const mergedTables: Record<string, Record<string, unknown>[]> = {};
  const mergedCounts: Record<string, number> = {};
  let totalRowCount = 0;

  for (const spec of WORKSLOP_BACKUP_TABLES) {
    const rowMap = new Map<string, Record<string, unknown>>();

    for (const row of baseEnvelope.tables[spec.name] ?? []) {
      rowMap.set(getRowPrimaryKey(spec, row), row);
    }

    for (const deletedKey of diffEnvelope.deletedIds?.[spec.name] ?? []) {
      rowMap.delete(deletedKey);
    }

    for (const row of diffEnvelope.tables[spec.name] ?? []) {
      rowMap.set(getRowPrimaryKey(spec, row), row);
    }

    const combinedRows = Array.from(rowMap.values());
    mergedTables[spec.name] = combinedRows;
    mergedCounts[spec.name] = combinedRows.length;
    totalRowCount += combinedRows.length;
  }

  const fileMap = new Map<string, BackupStorageFile>();
  for (const file of baseEnvelope.storageFiles ?? []) {
    fileMap.set(`${file.bucket}::${file.path}`, file);
  }
  for (const [bucket, paths] of Object.entries(
    diffEnvelope.deletedStoragePaths ?? {}
  )) {
    for (const p of paths) {
      fileMap.delete(`${bucket}::${p}`);
    }
  }
  for (const file of diffEnvelope.storageFiles ?? []) {
    fileMap.set(`${file.bucket}::${file.path}`, file);
  }

  return {
    format: diffEnvelope.format,
    backupType: "differential",
    periodMonth: diffEnvelope.periodMonth,
    baseBackupId: diffEnvelope.baseBackupId,
    baseBackupCreatedAt:
      diffEnvelope.baseBackupCreatedAt ?? baseEnvelope.generatedAt,
    generatedAt: diffEnvelope.generatedAt,
    tableCounts: mergedCounts,
    totalRowCount,
    tables: mergedTables,
    deletedIds: diffEnvelope.deletedIds,
    storageFiles: Array.from(fileMap.values()),
    deletedStoragePaths: diffEnvelope.deletedStoragePaths,
    authUsers: diffEnvelope.authUsers ?? baseEnvelope.authUsers,
  };
}

/**
 * Filters out rows belonging to `auth.users` IDs that do not exist in the
 * target Supabase project, preventing FK constraint failures on restore.
 */
export function filterOrphanedUserRows(
  tables: Record<string, Record<string, unknown>[]>,
  validAuthUserIds: ReadonlySet<string>,
  selectedTables?: BackupTableName[]
): {
  filteredTables: Record<string, Record<string, unknown>[]>;
  skippedByTable: Record<string, number>;
  totalSkipped: number;
} {
  const allowedSet = selectedTables ? new Set(selectedTables) : null;
  const filteredTables: Record<string, Record<string, unknown>[]> = {};
  const skippedByTable: Record<string, number> = {};
  let totalSkipped = 0;

  for (const spec of WORKSLOP_BACKUP_TABLES) {
    if (allowedSet && !allowedSet.has(spec.name)) {
      continue;
    }

    const rows = tables[spec.name] ?? [];
    if (!spec.authUserColumn) {
      filteredTables[spec.name] = rows;
      continue;
    }

    const kept: Record<string, unknown>[] = [];
    let skipped = 0;

    for (const row of rows) {
      const ownerId = row[spec.authUserColumn];
      if (typeof ownerId === "string" && validAuthUserIds.has(ownerId)) {
        kept.push(row);
      } else {
        skipped += 1;
      }
    }

    filteredTables[spec.name] = kept;
    if (skipped > 0) {
      skippedByTable[spec.name] = skipped;
      totalSkipped += skipped;
    }
  }

  return { filteredTables, skippedByTable, totalSkipped };
}

async function fetchLiveAuthUserIds(): Promise<Set<string>> {
  const supabase = createAdminClient();
  const ids = new Set<string>();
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
      ids.add(user.id);
    }
    if (data.users.length < perPage) {
      break;
    }
    page += 1;
  }

  return ids;
}

async function downloadStoredArchive(storagePath: string): Promise<Buffer> {
  const supabase = createAdminClient();
  const { data: blob, error } = await supabase.storage
    .from(DB_BACKUPS_BUCKET)
    .download(storagePath);

  if (error || !blob) {
    throw new Error(
      `Could not download archive "${storagePath}" from storage: ${error?.message ?? "not found"}`
    );
  }

  return Buffer.from(await blob.arrayBuffer());
}

export interface RestorePreviewResult {
  ok: boolean;
  error?: string;
  source: "stored" | "upload";
  backupId?: string;
  format?: string;
  backupType?: BackupType;
  periodMonth?: string;
  generatedAt?: string;
  checksumSha256?: string;
  checksumVerified?: boolean | null;
  chainedBaseBackup?: {
    id: string;
    generatedAt: string;
    periodMonth: string;
  } | null;
  standaloneDifferentialWarning?: boolean;
  tables?: Array<{
    name: BackupTableName;
    rowCount: number;
    orphanedCount: number;
    restorableCount: number;
    dependsOn: readonly BackupTableName[];
  }>;
  totalRows?: number;
  totalOrphanedRows?: number;
  totalRestorableRows?: number;
  storageFileCount?: number;
  storageFilesByBucket?: Record<string, number>;
  authUserCountInBackup?: number;
}

async function buildPreviewFromEnvelope(options: {
  source: "stored" | "upload";
  backupId?: string;
  envelope: BackupEnvelope;
  sha256: string;
  checksumVerified: boolean | null;
  chainedBaseBackup: RestorePreviewResult["chainedBaseBackup"];
  standaloneDifferentialWarning: boolean;
}): Promise<RestorePreviewResult> {
  const validAuthUserIds = await fetchLiveAuthUserIds();
  const { skippedByTable, totalSkipped } = filterOrphanedUserRows(
    options.envelope.tables,
    validAuthUserIds
  );

  let totalRows = 0;
  const tables = WORKSLOP_BACKUP_TABLES.map((spec) => {
    const rowCount = options.envelope.tables[spec.name]?.length ?? 0;
    const orphanedCount = skippedByTable[spec.name] ?? 0;
    totalRows += rowCount;
    return {
      name: spec.name,
      rowCount,
      orphanedCount,
      restorableCount: Math.max(0, rowCount - orphanedCount),
      dependsOn: spec.dependsOn,
    };
  });

  const storageFilesByBucket: Record<string, number> = {};
  for (const file of options.envelope.storageFiles ?? []) {
    storageFilesByBucket[file.bucket] =
      (storageFilesByBucket[file.bucket] ?? 0) + 1;
  }

  return {
    ok: true,
    source: options.source,
    backupId: options.backupId,
    format: options.envelope.format,
    backupType: options.envelope.backupType,
    periodMonth: options.envelope.periodMonth,
    generatedAt: options.envelope.generatedAt,
    checksumSha256: options.sha256,
    checksumVerified: options.checksumVerified,
    chainedBaseBackup: options.chainedBaseBackup,
    standaloneDifferentialWarning: options.standaloneDifferentialWarning,
    tables,
    totalRows,
    totalOrphanedRows: totalSkipped,
    totalRestorableRows: Math.max(0, totalRows - totalSkipped),
    storageFileCount: options.envelope.storageFiles?.length ?? 0,
    storageFilesByBucket,
    authUserCountInBackup: options.envelope.authUsers?.length ?? 0,
  };
}

async function loadEffectiveStoredEnvelope(backupId: string): Promise<{
  effectiveEnvelope: BackupEnvelope;
  sha256: string;
  checksumVerified: boolean;
  chainedBaseBackup: RestorePreviewResult["chainedBaseBackup"];
  standaloneDifferentialWarning: boolean;
  restoreCount: number;
}> {
  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("db_backups")
    .select("*")
    .eq("id", backupId)
    .maybeSingle();

  if (error || !row) {
    throw new Error("Backup record not found.");
  }

  const bytes = await downloadStoredArchive(row.storage_path as string);
  const parsed = parseBackupArchive(bytes);
  const checksumVerified =
    !row.checksum_sha256 || parsed.sha256 === row.checksum_sha256;

  let effectiveEnvelope = parsed.envelope;
  let chainedBaseBackup: RestorePreviewResult["chainedBaseBackup"] = null;
  let standaloneDifferentialWarning = false;

  if (parsed.envelope.backupType === "differential") {
    const baseId =
      (row.base_backup_id as string | null) ?? parsed.envelope.baseBackupId;

    if (baseId) {
      const { data: baseRow } = await supabase
        .from("db_backups")
        .select("id, storage_path, period_month, created_at, checksum_sha256")
        .eq("id", baseId)
        .maybeSingle();

      if (baseRow?.storage_path) {
        const baseBytes = await downloadStoredArchive(
          baseRow.storage_path as string
        );
        const baseParsed = parseBackupArchive(baseBytes);
        effectiveEnvelope = mergeFullAndDifferential(
          baseParsed.envelope,
          parsed.envelope
        );
        chainedBaseBackup = {
          id: baseRow.id as string,
          generatedAt: baseParsed.envelope.generatedAt,
          periodMonth: baseParsed.envelope.periodMonth,
        };
      } else {
        standaloneDifferentialWarning = true;
      }
    } else {
      standaloneDifferentialWarning = true;
    }
  }

  return {
    effectiveEnvelope,
    sha256: parsed.sha256,
    checksumVerified,
    chainedBaseBackup,
    standaloneDifferentialWarning,
    restoreCount:
      typeof row.restore_count === "number" ? row.restore_count : 0,
  };
}

export async function previewStoredBackupRestore(
  backupId: string
): Promise<RestorePreviewResult> {
  try {
    const loaded = await loadEffectiveStoredEnvelope(backupId);
    return await buildPreviewFromEnvelope({
      source: "stored",
      backupId,
      envelope: loaded.effectiveEnvelope,
      sha256: loaded.sha256,
      checksumVerified: loaded.checksumVerified,
      chainedBaseBackup: loaded.chainedBaseBackup,
      standaloneDifferentialWarning: loaded.standaloneDifferentialWarning,
    });
  } catch (err) {
    return {
      ok: false,
      source: "stored",
      backupId,
      error:
        err instanceof Error ? err.message : "Failed to preview backup restore.",
    };
  }
}

export async function previewUploadedBackupRestore(
  bytes: Buffer
): Promise<RestorePreviewResult> {
  try {
    const parsed = parseBackupArchive(bytes);
    return await buildPreviewFromEnvelope({
      source: "upload",
      envelope: parsed.envelope,
      sha256: parsed.sha256,
      checksumVerified: null,
      chainedBaseBackup: null,
      standaloneDifferentialWarning:
        parsed.envelope.backupType === "differential",
    });
  } catch (err) {
    return {
      ok: false,
      source: "upload",
      error:
        err instanceof Error ? err.message : "Failed to parse uploaded backup.",
    };
  }
}

export interface RestoreExecutionOptions {
  mode: RestoreMode;
  selectedTables?: BackupTableName[];
  restoreStorageFiles?: boolean;
  adminId: string;
}

export interface RestoreExecutionResult {
  ok: boolean;
  error?: string;
  mode: RestoreMode;
  safetyBackupId?: string;
  restoredTables?: Record<string, number>;
  totalRowsRestored?: number;
  skippedOrphanedByTable?: Record<string, number>;
  totalOrphanedSkipped?: number;
  storageFilesRestored?: number;
  storageFilesRemoved?: number;
  autoIncludedParents?: BackupTableName[];
  chainedBaseBackupId?: string | null;
}

async function applyEnvelopeRestore(
  envelope: BackupEnvelope,
  options: RestoreExecutionOptions,
  chainedBaseBackupId: string | null
): Promise<RestoreExecutionResult> {
  const supabase = createAdminClient();

  // 1. Always create an automatic pre-restore safety backup first.
  const safety = await runDatabaseBackup({
    requestedType: "full",
    triggerSource: "manual",
    triggeredBy: options.adminId,
  });

  if (!safety.ok || !safety.backup) {
    return {
      ok: false,
      mode: options.mode,
      error: `Pre-restore safety backup failed (${safety.error ?? "unknown"}). Restore aborted so your live data remains untouched.`,
    };
  }

  const { orderedTables, autoIncludedParents } = resolveSelectedTables(
    options.selectedTables
  );
  const validAuthUserIds = await fetchLiveAuthUserIds();
  const { filteredTables, skippedByTable, totalSkipped } =
    filterOrphanedUserRows(envelope.tables, validAuthUserIds, orderedTables);

  // 2. If Exact Rollback (replace), clear selected tables in reverse FK order.
  if (options.mode === "replace") {
    const reverseOrder = [...orderedTables].reverse();
    for (const tableName of reverseOrder) {
      const spec = BACKUP_TABLE_MAP.get(tableName)!;
      const pkCol = spec.primaryKey[0];
      const { error: delError } = await supabase
        .from(tableName)
        .delete()
        .not(pkCol, "is", null);

      if (delError) {
        return {
          ok: false,
          mode: options.mode,
          safetyBackupId: safety.backup.id,
          error: `Failed clearing table "${tableName}" during rollback: ${delError.message}. Your pre-restore safety backup (${safety.backup.id}) is available.`,
        };
      }
    }
  }

  // 3. Upsert snapshot rows in strict parent-before-child order (batches of 500).
  const restoredTables: Record<string, number> = {};
  let totalRowsRestored = 0;
  const chunkSize = 500;

  for (const tableName of orderedTables) {
    const spec = BACKUP_TABLE_MAP.get(tableName)!;
    const rows = filteredTables[tableName] ?? [];
    const onConflict = spec.primaryKey.join(",");

    for (let i = 0; i < rows.length; i += chunkSize) {
      const batch = rows.slice(i, i + chunkSize);
      const { error: upsertError } = await supabase
        .from(tableName)
        .upsert(batch, { onConflict });

      if (upsertError) {
        return {
          ok: false,
          mode: options.mode,
          safetyBackupId: safety.backup.id,
          restoredTables,
          totalRowsRestored,
          error: `Failed restoring table "${tableName}": ${upsertError.message}. Your pre-restore safety backup (${safety.backup.id}) is available.`,
        };
      }
    }

    restoredTables[tableName] = rows.length;
    totalRowsRestored += rows.length;
  }

  // 4. Restore user Storage files (resumes, avatars, feedback-attachments).
  let storageFilesRestored = 0;
  let storageFilesRemoved = 0;

  if (options.restoreStorageFiles !== false && envelope.storageFiles) {
    for (const file of envelope.storageFiles) {
      const buffer = Buffer.from(file.dataBase64, "base64");
      const { error: uploadError } = await supabase.storage
        .from(file.bucket)
        .upload(file.path, buffer, {
          contentType: file.contentType || "application/octet-stream",
          upsert: true,
        });

      if (!uploadError) {
        storageFilesRestored += 1;
      }
    }

    if (options.mode === "replace" && envelope.deletedStoragePaths) {
      for (const [bucket, paths] of Object.entries(
        envelope.deletedStoragePaths
      )) {
        if (
          paths.length > 0 &&
          WORKSLOP_USER_STORAGE_BUCKETS.includes(bucket as UserStorageBucket)
        ) {
          const { error: rmError } = await supabase.storage
            .from(bucket)
            .remove(paths);
          if (!rmError) {
            storageFilesRemoved += paths.length;
          }
        }
      }
    }
  }

  try {
    revalidatePath("/admin");
    revalidatePath("/admin/backups");
    revalidatePath("/app");
  } catch {
    // Safe outside Next.js request context.
  }

  return {
    ok: true,
    mode: options.mode,
    safetyBackupId: safety.backup.id,
    restoredTables,
    totalRowsRestored,
    skippedOrphanedByTable: skippedByTable,
    totalOrphanedSkipped: totalSkipped,
    storageFilesRestored,
    storageFilesRemoved,
    autoIncludedParents,
    chainedBaseBackupId,
  };
}

export async function executeStoredBackupRestore(
  backupId: string,
  options: RestoreExecutionOptions
): Promise<RestoreExecutionResult> {
  try {
    const loaded = await loadEffectiveStoredEnvelope(backupId);
    if (!loaded.checksumVerified) {
      return {
        ok: false,
        mode: options.mode,
        error:
          "SHA-256 integrity check failed for this backup archive. Restore aborted.",
      };
    }

    const result = await applyEnvelopeRestore(
      loaded.effectiveEnvelope,
      options,
      loaded.chainedBaseBackup?.id ?? null
    );

    if (result.ok) {
      const supabase = createAdminClient();
      // Best-effort audit update (safe even if restore-audit migration isn't applied yet).
      await supabase
        .from("db_backups")
        .update({
          last_restored_at: new Date().toISOString(),
          last_restored_by: options.adminId,
          restore_count: loaded.restoreCount + 1,
        })
        .eq("id", backupId);
    }

    return result;
  } catch (err) {
    return {
      ok: false,
      mode: options.mode,
      error: err instanceof Error ? err.message : "Database restore failed.",
    };
  }
}

export async function executeUploadedBackupRestore(
  bytes: Buffer,
  options: RestoreExecutionOptions
): Promise<RestoreExecutionResult> {
  try {
    const parsed = parseBackupArchive(bytes);
    return await applyEnvelopeRestore(parsed.envelope, options, null);
  } catch (err) {
    return {
      ok: false,
      mode: options.mode,
      error:
        err instanceof Error ? err.message : "Backup file import failed.",
    };
  }
}
