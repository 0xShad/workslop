import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin, verifyAdminPassword } from "@/lib/admin/auth";
import {
  VALID_BACKUP_TABLE_NAMES,
  executeStoredBackupRestore,
  previewStoredBackupRestore,
} from "@/lib/admin/backup-restore";

export const maxDuration = 60;

const backupIdSchema = z.string().uuid("Invalid backup identifier.");

const restoreRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("preview"),
  }),
  z.object({
    action: z.literal("restore"),
    password: z.string().min(1, "Please enter your admin password."),
    mode: z.enum(["merge", "replace"]).default("merge"),
    confirmText: z.string().optional(),
    selectedTables: z.array(z.enum(VALID_BACKUP_TABLE_NAMES)).optional(),
    restoreStorageFiles: z.boolean().optional().default(true),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin authorization required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const validId = backupIdSchema.safeParse(id);
  if (!validId.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid backup identifier." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = restoreRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Invalid restore parameters.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.action === "preview") {
    const preview = await previewStoredBackupRestore(validId.data);
    return NextResponse.json(preview, {
      status: preview.ok ? 200 : 400,
    });
  }

  if (
    parsed.data.mode === "replace" &&
    parsed.data.confirmText?.trim() !== "RESTORE"
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Type "RESTORE" to confirm Exact Rollback mode.',
      },
      { status: 400 }
    );
  }

  const verified = await verifyAdminPassword(admin, parsed.data.password);
  if (!verified) {
    return NextResponse.json(
      { ok: false, error: "Incorrect admin password. Restore denied." },
      { status: 401 }
    );
  }

  const result = await executeStoredBackupRestore(validId.data, {
    mode: parsed.data.mode,
    selectedTables: parsed.data.selectedTables,
    restoreStorageFiles: parsed.data.restoreStorageFiles,
    adminId: admin.id,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 500,
  });
}
