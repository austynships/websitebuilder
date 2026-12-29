import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Counts a hit against `key` and returns true while it's within `limit` per
 * `windowSeconds`. Postgres-backed (public.check_rate_limit), so it holds
 * across serverless instances. Throws if the database can't be reached.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await supabaseAdmin().rpc("check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`Rate limit check failed: ${error.message}`);
  return data === true;
}

/** A hash of the caller's IP address, for rate-limit keys. The raw IP is never stored. */
export async function clientIpHash(): Promise<string> {
  const h = await headers();
  // On Vercel, x-forwarded-for is set by the platform; its first entry is the client.
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}
