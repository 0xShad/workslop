import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin } from "@/lib/admin/auth";
import {
  deleteDatabaseBackup,
  listDatabaseBackups,
  runDatabaseBackup,
} from "@/lib/admin/backups";

export const maxDuration = 60;

const createBackupSchema = z.object({
  type: z.enum(["full", "differential", "auto"]).default("auto"),
});

const deleteBackupSchema = z.object({
  id: z.string().uuid("Invalid backup identifier."),
});

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin authorization required." },
      { status: 401 }
    );
  }

  const backups = await listDatabaseBackups();
  return NextResponse.json({ ok: true, backups });
}

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin authorization required." },
      { status: 401 }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = createBackupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid backup type." },
      { status: 400 }
    );
  }

  const result = await runDatabaseBackup({
    requestedType: parsed.data.type,
    triggerSource: "manual",
    triggeredBy: admin.id,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 500,
  });
}

export async function DELETE(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin authorization required." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsed = deleteBackupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid backup identifier." },
      { status: 400 }
    );
  }

  const result = await deleteDatabaseBackup(parsed.data.id);
  return NextResponse.json(result, {
    status: result.ok ? 200 : 400,
  });
}
