import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin, verifyAdminPassword } from "@/lib/admin/auth";
import {
  VALID_BACKUP_TABLE_NAMES,
  executeUploadedBackupRestore,
  previewUploadedBackupRestore,
} from "@/lib/admin/backup-restore";
import type { BackupTableName } from "@/lib/admin/backups";

export const maxDuration = 60;

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

const tableListSchema = z.array(z.enum(VALID_BACKUP_TABLE_NAMES));

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin authorization required." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Expected multipart/form-data upload." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Please select a .json.gz or .json backup file." },
      { status: 400 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Backup file exceeds the 50 MB upload limit." },
      { status: 413 }
    );
  }

  const action = String(formData.get("action") ?? "preview");
  const bytes = Buffer.from(await file.arrayBuffer());

  if (action === "preview") {
    const preview = await previewUploadedBackupRestore(bytes);
    return NextResponse.json(preview, {
      status: preview.ok ? 200 : 400,
    });
  }

  if (action !== "restore") {
    return NextResponse.json(
      { ok: false, error: "Unsupported import action." },
      { status: 400 }
    );
  }

  const password = String(formData.get("password") ?? "");
  const modeRaw = String(formData.get("mode") ?? "merge");
  const mode = modeRaw === "replace" ? "replace" : "merge";
  const confirmText = String(formData.get("confirmText") ?? "");
  const restoreStorageFiles =
    String(formData.get("restoreStorageFiles") ?? "true") !== "false";

  if (!password) {
    return NextResponse.json(
      { ok: false, error: "Please enter your admin password." },
      { status: 400 }
    );
  }

  if (mode === "replace" && confirmText.trim() !== "RESTORE") {
    return NextResponse.json(
      {
        ok: false,
        error: 'Type "RESTORE" to confirm Exact Rollback mode.',
      },
      { status: 400 }
    );
  }

  let selectedTables: BackupTableName[] | undefined;
  const rawTables = formData.get("selectedTables");
  if (typeof rawTables === "string" && rawTables.trim().length > 0) {
    try {
      const parsedTables = tableListSchema.safeParse(JSON.parse(rawTables));
      if (!parsedTables.success) {
        return NextResponse.json(
          { ok: false, error: "Invalid table selection." },
          { status: 400 }
        );
      }
      selectedTables = parsedTables.data;
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid selectedTables JSON." },
        { status: 400 }
      );
    }
  }

  const verified = await verifyAdminPassword(admin, password);
  if (!verified) {
    return NextResponse.json(
      { ok: false, error: "Incorrect admin password. Import denied." },
      { status: 401 }
    );
  }

  const result = await executeUploadedBackupRestore(bytes, {
    mode,
    selectedTables,
    restoreStorageFiles,
    adminId: admin.id,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 500,
  });
}
