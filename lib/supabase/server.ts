import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

export async function createClient() {
  // With Next.js 16 Partial Prefetching + Cache Components, `cookies()` can resolve
  // during runtime prerendering; `await io()` ensures Supabase Auth's internal
  // `Date.now()` reads execute at request time rather than during prerender.
  await io();
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is not allowed.
          // Session refresh is handled by proxy.ts on incoming requests.
        }
      },
    },
  });
}
