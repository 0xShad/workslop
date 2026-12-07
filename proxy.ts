import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|auth/callback|api/cron/jobs-sync|api/cron/db-backup|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
