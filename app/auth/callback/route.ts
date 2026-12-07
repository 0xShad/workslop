import { NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

function resolveRedirectOrigin(request: Request, fallbackOrigin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";
  if (!isLocalEnv && forwardedHost) {
    return `https://${forwardedHost}`;
  }
  return fallbackOrigin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const nextPath = sanitizeRedirectPath(nextParam);
  const redirectOrigin = resolveRedirectOrigin(request, origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const meta = user.user_metadata ?? {};
        const oauthFullName =
          (typeof meta.full_name === "string" && meta.full_name.trim()) ||
          (typeof meta.name === "string" && meta.name.trim()) ||
          "";
        const oauthAvatarUrl =
          (typeof meta.avatar_url === "string" && meta.avatar_url.trim()) ||
          (typeof meta.picture === "string" && meta.picture.trim()) ||
          "";

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, avatar_url, onboarding_completed")
          .eq("id", user.id)
          .maybeSingle();

        if (profile) {
          const updates: { full_name?: string; avatar_url?: string } = {};
          if (!profile.full_name && oauthFullName) {
            updates.full_name = oauthFullName;
          }
          if (!profile.avatar_url && oauthAvatarUrl) {
            updates.avatar_url = oauthAvatarUrl;
          }

          if (Object.keys(updates).length > 0) {
            await supabase
              .from("profiles")
              .update(updates)
              .eq("id", user.id);
          }

          if (!profile.onboarding_completed && nextPath === "/app") {
            return NextResponse.redirect(`${redirectOrigin}/app?tour=1`);
          }
        }
      }

      return NextResponse.redirect(`${redirectOrigin}${nextPath}`);
    }
  }

  return NextResponse.redirect(
    `${redirectOrigin}/login?error=auth_callback_failed`
  );
}
