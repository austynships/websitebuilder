"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getPlan, sitesRoot } from "@/lib/dashboard/data";
import { PLANS } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { hostTag, siteTag } from "@/lib/sites/public";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { DomainProviderError } from "./provider";
import { DomainInputError, connectDomain, disconnectDomain, refreshDomain, type DomainRow } from "./service";
import { toDomainView, type DomainView } from "./view";

// Dashboard actions for custom domains (PRD 8.9). Each one checks the user,
// that they own the site and, for connecting, that they are on Pro.

export type DomainActionResult = { ok: true; domains: DomainView[]; message?: string } | { ok: false; message: string; domains?: DomainView[] };

const OOPS = "Something went wrong on our end. Please try again.";
const PROVIDER_DOWN = "We couldn't reach our hosting provider. Please try again in a minute.";
const uuid = z.uuid();
const COLUMNS = "id, site_id, hostname, role, status, dns_records, last_checked_at, last_error, disable_after";

async function ownedSite(siteId: string) {
  const user = await requireUser();
  if (!uuid.safeParse(siteId).success) return null;
  const supabase = await createClient();
  // RLS returns the site only to its owner.
  const { data, error } = await supabase.from("sites").select("id, subdomain").eq("id", siteId).maybeSingle<{ id: string; subdomain: string }>();
  if (error) throw new Error(`Site lookup failed: ${error.message}`);
  return data ? { user, site: data } : null;
}

async function siteDomains(siteId: string): Promise<DomainRow[]> {
  const { data, error } = await supabaseAdmin().from("domains").select(COLUMNS).eq("site_id", siteId).order("role");
  if (error) throw new Error(`Domain lookup failed: ${error.message}`);
  return (data ?? []) as DomainRow[];
}

/** The public site's address and canonical URLs depend on domains: expire its cache. */
function expire(siteId: string, subdomain: string, hostnames: string[]) {
  updateTag(siteTag(siteId));
  for (const h of [`${subdomain}.${sitesRoot()}`, ...hostnames]) updateTag(hostTag(h));
}

function failure(err: unknown, action: string): { ok: false; message: string } {
  if (err instanceof DomainInputError) return { ok: false, message: err.message };
  console.error(`Domain ${action} failed:`, err instanceof Error ? err.message : err);
  return { ok: false, message: err instanceof DomainProviderError ? PROVIDER_DOWN : OOPS };
}

export async function connectDomainAction(siteId: string, input: string): Promise<DomainActionResult> {
  const owned = await ownedSite(siteId);
  if (!owned) return { ok: false, message: "Site not found." };
  // Checked on the server, so Free users can't connect a domain by calling this directly.
  if (!PLANS[await getPlan(owned.user)].customDomains) {
    return { ok: false, message: "Custom domains are included with Pro." };
  }
  if (typeof input !== "string" || input.length > 300) return { ok: false, message: "Enter a domain name, like example.com." };
  if (!(await rateLimit(`domain:user:${owned.user.id}`, 20, 3600))) {
    return { ok: false, message: "Too many domain changes. Please wait a while and try again." };
  }
  try {
    const rows = await connectDomain(siteId, input);
    expire(siteId, owned.site.subdomain, rows.map((r) => r.hostname));
    return { ok: true, domains: (await siteDomains(siteId)).map(toDomainView) };
  } catch (err) {
    return failure(err, "connect");
  }
}

/** Rechecks every domain on the site with the provider. Used by "Check now" and the screen's polling. */
export async function checkDomainsAction(siteId: string): Promise<DomainActionResult> {
  const owned = await ownedSite(siteId);
  if (!owned) return { ok: false, message: "Site not found." };
  if (!(await rateLimit(`domain-check:user:${owned.user.id}`, 600, 3600))) {
    return { ok: false, message: "Checking too often. Please wait a minute." };
  }
  try {
    const before = await siteDomains(siteId);
    const after: DomainRow[] = [];
    for (const row of before) after.push(row.status === "disabled" ? row : await refreshDomain(row.hostname));
    if (after.some((row, i) => row.status !== before[i]?.status)) {
      expire(siteId, owned.site.subdomain, after.map((r) => r.hostname));
    }
    return { ok: true, domains: after.map(toDomainView) };
  } catch (err) {
    return failure(err, "check");
  }
}

/** Disconnects the site's custom domain (and its www redirect). */
export async function removeDomainAction(siteId: string, hostname: string): Promise<DomainActionResult> {
  const owned = await ownedSite(siteId);
  if (!owned) return { ok: false, message: "Site not found." };
  if (!(await rateLimit(`domain:user:${owned.user.id}`, 20, 3600))) {
    return { ok: false, message: "Too many domain changes. Please wait a while and try again." };
  }
  const rows = await siteDomains(siteId);
  const target = rows.find((r) => r.hostname === hostname);
  if (!target) return { ok: false, message: "That domain isn't connected to this site." };
  const primary = target.role === "primary" ? target : rows.find((r) => r.role === "primary");
  try {
    await disconnectDomain(primary?.hostname ?? target.hostname);
    expire(siteId, owned.site.subdomain, rows.map((r) => r.hostname));
    return { ok: true, domains: (await siteDomains(siteId)).map(toDomainView), message: "Domain removed." };
  } catch (err) {
    // Whatever was detached is gone from our records; show what is left.
    const left = await siteDomains(siteId).catch(() => rows);
    expire(siteId, owned.site.subdomain, rows.map((r) => r.hostname));
    return { ...failure(err, "remove"), domains: left.map(toDomainView) };
  }
}
