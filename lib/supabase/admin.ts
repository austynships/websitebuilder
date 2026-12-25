import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env/public";
import { serverEnv } from "@/lib/env/server";

/**
 * Supabase client with the secret key. It bypasses RLS, so use it only in
 * server-only modules, and only after checking authentication and ownership
 * where a user is involved.
 */
export function supabaseAdmin(): SupabaseClient {
  // A new client per call: no state shared between requests or render passes.
  return createClient(publicEnv().NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
