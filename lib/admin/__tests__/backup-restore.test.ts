import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  filterOrphanedUserRows,
  mergeFullAndDifferential,
  parseBackupArchive,
  resolveSelectedTables,
} from "@/lib/admin/backup-restore";
import {
  BACKUP_FORMAT_V1,
  BACKUP_FORMAT_V2,
  BACKUP_TABLE_MAP,
  getRowPrimaryKey,
  type BackupEnvelope,
} from "@/lib/admin/backups";

function makeBaseEnvelope(
  overrides: Partial<BackupEnvelope> = {}
): BackupEnvelope {
  return {
    format: BACKUP_FORMAT_V2,
    backupType: "full",
    periodMonth: "2026-12",
    baseBackupId: null,
    baseBackupCreatedAt: null,
    generatedAt: "2026-12-01T02:00:00.000Z",
    tableCounts: { profiles: 2, saved_jobs: 2 },
    totalRowCount: 4,
    tables: {
      early_access_signups: [{ id: "ea-1", email: "early@example.com" }],
      profiles: [
        { id: "user-1", full_name: "Alice v1" },
        { id: "user-2", full_name: "Bob v1" },
      ],
      profile_experiences: [],
      applications: [{ id: "app-1", user_id: "user-1", company: "Acme" }],
      application_activities: [],
      resumes: [{ id: "res-1", user_id: "user-1", title: "Resume v1" }],
      job_sources: [{ id: "src-1", name: "Workslop PH" }],
      job_listings: [{ id: "job-1", source_id: "src-1", title: "Intern" }],
      saved_jobs: [
        { user_id: "user-1", job_id: "job-1" },
        { user_id: "user-2", job_id: "job-1" },
      ],
      ai_tailoring_sessions: [],
      feedback_submissions: [],
    },
    storageFiles: [
      {
        bucket: "avatars",
        path: "user-1/avatar.png",
        contentType: "image/png",
        sizeBytes: 4,
        updatedAt: "2026-12-01T01:00:00.000Z",
        dataBase64: Buffer.from("old1").toString("base64"),
      },
      {
        bucket: "resumes",
        path: "user-2/cv.pdf",
        contentType: "application/pdf",
        sizeBytes: 4,
        updatedAt: "2026-12-01T01:00:00.000Z",
        dataBase64: Buffer.from("pdf2").toString("base64"),
      },
    ],
    ...overrides,
  };
}

describe("database backup v2 & restore engine", () => {
  it("parses gzipped v2 archives and plain JSON v1 archives", () => {
    const v2 = makeBaseEnvelope();
    const gzBytes = gzipSync(Buffer.from(JSON.stringify(v2), "utf8"));
    const parsedGz = parseBackupArchive(gzBytes);
    expect(parsedGz.wasCompressed).toBe(true);
    expect(parsedGz.envelope.format).toBe(BACKUP_FORMAT_V2);
    expect(parsedGz.envelope.storageFiles).toHaveLength(2);
    expect(parsedGz.sha256).toHaveLength(64);

    const v1 = makeBaseEnvelope({
      format: BACKUP_FORMAT_V1,
      storageFiles: undefined,
    });
    const plainBytes = Buffer.from(JSON.stringify(v1), "utf8");
    const parsedPlain = parseBackupArchive(plainBytes);
    expect(parsedPlain.wasCompressed).toBe(false);
    expect(parsedPlain.envelope.format).toBe(BACKUP_FORMAT_V1);
  });

  it("rejects empty or invalid backup payloads", () => {
    expect(() => parseBackupArchive(Buffer.alloc(0))).toThrow(/empty/i);
    expect(() => parseBackupArchive(Buffer.from("not-json"))).toThrow(
      /valid JSON/i
    );
    expect(() =>
      parseBackupArchive(Buffer.from(JSON.stringify({ format: "unknown" })))
    ).toThrow(/Invalid workslop backup format/i);
  });

  it("serializes single and composite primary keys accurately", () => {
    const profileSpec = BACKUP_TABLE_MAP.get("profiles")!;
    const savedJobsSpec = BACKUP_TABLE_MAP.get("saved_jobs")!;

    expect(getRowPrimaryKey(profileSpec, { id: "user-1" })).toBe("user-1");
    expect(
      getRowPrimaryKey(savedJobsSpec, { user_id: "user-1", job_id: "job-9" })
    ).toBe("user-1::job-9");
  });

  it("resolves table selection with parent dependencies in FK-safe order", () => {
    const resolved = resolveSelectedTables(["ai_tailoring_sessions"]);
    expect(resolved.orderedTables).toEqual([
      "resumes",
      "job_sources",
      "job_listings",
      "ai_tailoring_sessions",
    ]);
    expect(resolved.autoIncludedParents).toEqual(
      expect.arrayContaining(["resumes", "job_listings", "job_sources"])
    );

    const savedOnly = resolveSelectedTables(["saved_jobs"]);
    expect(savedOnly.orderedTables).toEqual([
      "job_sources",
      "job_listings",
      "saved_jobs",
    ]);
  });

  it("chains Base Full + Differential including updates, tombstones, and storage files", () => {
    const base = makeBaseEnvelope();
    const diff: BackupEnvelope = {
      format: BACKUP_FORMAT_V2,
      backupType: "differential",
      periodMonth: "2026-12",
      baseBackupId: "base-full-id",
      baseBackupCreatedAt: base.generatedAt,
      generatedAt: "2026-12-10T02:00:00.000Z",
      tableCounts: { profiles: 1, resumes: 1 },
      totalRowCount: 2,
      tables: {
        profiles: [{ id: "user-1", full_name: "Alice v2" }],
        resumes: [{ id: "res-2", user_id: "user-1", title: "Resume v2" }],
      },
      deletedIds: {
        profiles: ["user-2"],
        saved_jobs: ["user-2::job-1"],
      },
      storageFiles: [
        {
          bucket: "avatars",
          path: "user-1/avatar.png",
          contentType: "image/png",
          sizeBytes: 4,
          updatedAt: "2026-12-09T01:00:00.000Z",
          dataBase64: Buffer.from("new1").toString("base64"),
        },
      ],
      deletedStoragePaths: {
        resumes: ["user-2/cv.pdf"],
      },
    };

    const merged = mergeFullAndDifferential(base, diff);

    expect(merged.tables.profiles).toEqual([
      { id: "user-1", full_name: "Alice v2" },
    ]);
    expect(merged.tables.resumes).toHaveLength(2);
    expect(merged.tables.saved_jobs).toEqual([
      { user_id: "user-1", job_id: "job-1" },
    ]);
    expect(merged.storageFiles).toHaveLength(1);
    expect(merged.storageFiles?.[0]?.dataBase64).toBe(
      Buffer.from("new1").toString("base64")
    );
  });

  it("skips rows referencing missing auth.users while preserving non-user tables", () => {
    const base = makeBaseEnvelope();
    const liveAuthUsers = new Set(["user-1"]);

    const { filteredTables, skippedByTable, totalSkipped } =
      filterOrphanedUserRows(base.tables, liveAuthUsers);

    expect(filteredTables.profiles).toEqual([
      { id: "user-1", full_name: "Alice v1" },
    ]);
    expect(filteredTables.saved_jobs).toEqual([
      { user_id: "user-1", job_id: "job-1" },
    ]);
    // Non-user tables are preserved regardless of auth.users
    expect(filteredTables.job_sources).toHaveLength(1);
    expect(filteredTables.early_access_signups).toHaveLength(1);

    expect(skippedByTable).toEqual({
      profiles: 1,
      saved_jobs: 1,
    });
    expect(totalSkipped).toBe(2);
  });
});
