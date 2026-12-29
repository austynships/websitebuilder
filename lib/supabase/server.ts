import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env/public";
import { authCookieOptions } from "./cookies";

/**
 * Supabase client acting as the signed-in user (RLS applies). Create one per
 * request. In Server Components cookie writes are ignored; the proxy refreshes
 * the session instead.
 */
export async function createClient() {
  const env = publicEnv();
  const cookieStore = await cookies();
  // The auth client reads the clock (token expiry); tell Next.js that's request-time work.
  await io();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: safe to ignore, the proxy refreshes sessions.
        }
      },
    },
  });
}
