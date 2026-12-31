import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { requireEnv } from "@/lib/env/server";
import { refreshDomain } from "@/lib/domains/service";
import { hostTag, siteTag } from "@/lib/sites/public";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Daily recheck of every pending and active custom domain (PRD 8.9), run by
// Vercel Cron (vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".

export const maxDuration = 300;

function authorized(request: NextRequest): boolean {
  let secret: string;
  try {
    secret = requireEnv("CRON_SECRET").CRON_SECRET;
  } catch {
    return false; // Not configured: refuse everything.
  }
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const { data, error } = await supabaseAdmin()
    .from("domains")
    .select("hostname, site_id, status")
    .in("status", ["pending_verification", "pending_dns", "active", "error"])
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(500);
  if (error) {
    console.error("Domain recheck: lookup failed:", error.message);
    return Response.json({ ok: false }, { status: 500 });
  }

  const counts: Record<string, number> = {};
  let failed = 0;
  for (const row of data ?? []) {
    try {
      const updated = await refreshDomain(row.hostname);
      counts[updated.status] = (counts[updated.status] ?? 0) + 1;
      if (updated.status !== row.status) {
        // Route handlers can't use updateTag; expire: 0 means no stale copy is served.
        revalidateTag(siteTag(row.site_id), { expire: 0 });
        revalidateTag(hostTag(row.hostname), { expire: 0 });
      }
    } catch (err) {
      failed += 1;
      console.error("Domain recheck failed for", row.hostname, err instanceof Error ? err.message : err);
    }
  }

  console.log("Domain recheck done:", JSON.stringify({ checked: data?.length ?? 0, failed, ...counts }));
  return Response.json({ ok: true, checked: data?.length ?? 0, failed, statuses: counts });
}
