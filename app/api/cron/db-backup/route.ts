import { NextResponse } from "next/server";
import {
  runDatabaseBackup,
  type RequestedBackupType,
} from "@/lib/admin/backups";
import { verifyIngestSecret } from "@/lib/jobs/ingest";

export const maxDuration = 60;

function authorizeCron(request: Request): NextResponse | null {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret || expectedSecret.trim().length < 8) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured on this server." },
      { status: 503 }
    );
  }

  if (!verifyIngestSecret(request.headers, expectedSecret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  return null;
}

async function handleBackupCron(request: Request) {
  const authError = authorizeCron(request);
  if (authError) return authError;

  const url = new URL(request.url);
  const typeParam = url.searchParams.get("type");
  const requestedType: RequestedBackupType =
    typeParam === "full" || typeParam === "differential" ? typeParam : "auto";

  const result = await runDatabaseBackup({
    requestedType,
    triggerSource: "cron",
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 500,
  });
}

/** Called daily at 2:00 AM PHT (18:00 UTC): Day 1 = Full, Days 2–31 = Differential. */
export async function GET(request: Request) {
  return handleBackupCron(request);
}

export async function POST(request: Request) {
  return handleBackupCron(request);
}
