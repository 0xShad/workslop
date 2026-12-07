import { NextResponse } from "next/server";
import { runDailyJobsSync } from "@/lib/jobs/daily-sync";
import { verifyIngestSecret } from "@/lib/jobs/ingest";

export const maxDuration = 60;

function authorizeCronRequest(request: Request): NextResponse | null {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret || expectedSecret.trim().length < 8) {
    return NextResponse.json(
      {
        ok: false,
        error: "CRON_SECRET is not configured on this server.",
      },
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

async function handleSync(request: Request) {
  const authError = authorizeCronRequest(request);
  if (authError) return authError;

  const url = new URL(request.url);
  let force = url.searchParams.get("force") === "1" || url.searchParams.get("force") === "true";

  if (!force && request.method === "POST") {
    try {
      const body = (await request.json()) as { force?: boolean } | null;
      if (body?.force === true) {
        force = true;
      }
    } catch {
      // Empty or non-JSON body is fine for manual triggers.
    }
  }

  const result = await runDailyJobsSync({ force });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
  });
}

/** Called automatically by Vercel Cron once per day (0 0 * * * UTC = 8:00 AM PHT). */
export async function GET(request: Request) {
  return handleSync(request);
}

/** Supports authorized manual sync triggers (optionally with ?force=1 or { "force": true }). */
export async function POST(request: Request) {
  return handleSync(request);
}
