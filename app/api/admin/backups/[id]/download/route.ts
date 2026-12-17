import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin, verifyAdminPassword } from "@/lib/admin/auth";
import { DB_BACKUPS_BUCKET } from "@/lib/admin/backups";
import { createAdminClient } from "@/lib/supabase/admin";

const downloadBodySchema = z.object({
  password: z.string().min(1, "Please enter your admin password."),
});

const backupIdSchema = z.string().uuid("Invalid backup identifier.");

/**
 * Step-up re-authentication download endpoint:
 * Admin must re-enter their password before streaming the gzipped backup archive.
 */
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
      { ok: false, error: "Password confirmation is required." },
      { status: 400 }
    );
  }

  const parsedBody = downloadBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { ok: false, error: "Please enter your admin password." },
      { status: 400 }
    );
  }

  const verified = await verifyAdminPassword(admin, parsedBody.data.password);
  if (!verified) {
    return NextResponse.json(
      { ok: false, error: "Incorrect password. Download denied." },
      { status: 401 }
    );
  }

  const adminClient = createAdminClient();
  const { data: backupRow, error: rowError } = await adminClient
    .from("db_backups")
    .select("id, backup_type, period_month, storage_path, download_count")
    .eq("id", validId.data)
    .maybeSingle();

  if (rowError || !backupRow) {
    return NextResponse.json(
      { ok: false, error: "Backup archive not found." },
      { status: 404 }
    );
  }

  const { data: fileBlob, error: downloadError } = await adminClient.storage
    .from(DB_BACKUPS_BUCKET)
    .download(backupRow.storage_path as string);

  if (downloadError || !fileBlob) {
    return NextResponse.json(
      { ok: false, error: "Backup file could not be retrieved from storage." },
      { status: 500 }
    );
  }

  // Record audit trail for this download
  await adminClient
    .from("db_backups")
    .update({
      last_downloaded_at: new Date().toISOString(),
      last_downloaded_by: admin.id,
      download_count: ((backupRow.download_count as number) ?? 0) + 1,
    })
    .eq("id", validId.data);

  const fileName = `workslop-${String(backupRow.storage_path).replace("/", "-")}`;
  const bytes = Buffer.from(await fileBlob.arrayBuffer());

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": String(bytes.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store, private",
    },
  });
}
