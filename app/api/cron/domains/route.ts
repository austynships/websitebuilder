import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { requireEnv } from "@/lib/env/server";
import { disableDomain, refreshDomain } from "@/lib/domains/service";
import { hostTag, siteTag } from "@/lib/sites/public";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Daily job (PRD 8.9), run by Vercel Cron (vercel.json), which sends
// "Authorization: Bearer $CRON_SECRET":
// 1. Disables custom domains whose grace period after Pro ended is over.
// 2. Rechecks every pending and active custom domain.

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

  const db = supabaseAdmin();
  const expire = (siteId: string, hostname: string) => {
    // Route handlers can't use updateTag; expire: 0 means no stale copy is served.
    revalidateTag(siteTag(siteId), { expire: 0 });
    revalidateTag(hostTag(hostname), { expire: 0 });
  };

  // 1. Grace periods that are over. Redirect (www) domains first, then primaries.
  const { data: due, error: dueError } = await db
    .from("domains")
    .select("hostname, site_id, role, site:sites!inner(owner_id)")
    .lte("disable_after", new Date().toISOString())
    .neq("status", "disabled")
    .order("role", { ascending: false })
    .returns<{ hostname: string; site_id: string; role: string; site: { owner_id: string } }[]>();
  if (dueError) {
    console.error("Domain job: grace lookup failed:", dueError.message);
    return Response.json({ ok: false }, { status: 500 });
  }
  let disabled = 0;
  for (const row of due ?? []) {
    try {
      // The webhook clears disable_after when Pro comes back; check again anyway.
      const { data: pro, error: proError } = await db.rpc("has_pro_access", { p_user: row.site.owner_id });
      if (proError) throw new Error(proError.message);
      if (pro === true) {
        await db.from("domains").update({ disable_after: null }).eq("hostname", row.hostname);
        continue;
      }
      await disableDomain(row.hostname);
      disabled += 1;
      expire(row.site_id, row.hostname);
    } catch (err) {
      console.error("Domain job: disabling failed for", row.hostname, err instanceof Error ? err.message : err);
    }
  }

  // 2. Rechecks.
  const { data, error } = await db
    .from("domains")
    .select("hostname, site_id, status")
    .in("status", ["pending_verification", "pending_dns", "active", "error"])
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(500);
  if (error) {
    console.error("Domain job: lookup failed:", error.message);
    return Response.json({ ok: false }, { status: 500 });
  }

  const counts: Record<string, number> = {};
  let failed = 0;
  for (const row of data ?? []) {
    try {
      const updated = await refreshDomain(row.hostname);
      counts[updated.status] = (counts[updated.status] ?? 0) + 1;
      if (updated.status !== row.status) expire(row.site_id, row.hostname);
    } catch (err) {
      failed += 1;
      console.error("Domain recheck failed for", row.hostname, err instanceof Error ? err.message : err);
    }
  }

  console.log("Domain job done:", JSON.stringify({ disabled, checked: data?.length ?? 0, failed, ...counts }));
  return Response.json({ ok: true, disabled, checked: data?.length ?? 0, failed, statuses: counts });
}
