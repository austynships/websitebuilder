import "server-only";
import { publicEnv } from "@/lib/env/public";
import { supabaseAdmin } from "@/lib/supabase/admin";
import * as provider from "./provider";
import { normalizeCustomDomain } from "./validate";

// Connects, checks and disconnects customer domains: the domain provider plus
// our `domains` table. Callers must check that the user owns the site first.

export type DomainStatus = "pending_verification" | "pending_dns" | "active" | "error" | "disabled";

export type DomainRow = {
  id: string;
  site_id: string;
  hostname: string;
  role: "primary" | "redirect";
  status: DomainStatus;
  dns_records: provider.DnsRecord[];
  last_checked_at: string | null;
  last_error: string | null;
  disable_after: string | null;
};

export class DomainInputError extends Error {}

const COLUMNS = "id, site_id, hostname, role, status, dns_records, last_checked_at, last_error, disable_after";

/** Shown on the Domain tab once the grace period after Pro ends is over. */
export const DISABLED_MESSAGE = "Your Pro plan ended, so this domain was disconnected. Upgrade to Pro, then disconnect it here and connect it again.";

async function ownerHasPro(siteId: string): Promise<boolean> {
  const db = supabaseAdmin();
  const { data: site, error } = await db.from("sites").select("owner_id").eq("id", siteId).maybeSingle<{ owner_id: string }>();
  if (error) throw new Error(`Site lookup failed: ${error.message}`);
  if (!site) return false;
  const { data, error: rpcError } = await db.rpc("has_pro_access", { p_user: site.owner_id });
  if (rpcError) throw new Error(`Plan check failed: ${rpcError.message}`);
  return data === true;
}

function hostConfig() {
  const env = publicEnv();
  return { appHost: env.NEXT_PUBLIC_APP_HOST, sitesRoot: env.NEXT_PUBLIC_SITES_ROOT };
}

/**
 * Only call this for a hostname Vercel has verified and reports as configured.
 * One HEAD request with a short timeout; redirects are not followed.
 */
async function httpsReachable(hostname: string): Promise<{ ok: boolean; error: string | null }> {
  try {
    const res = await fetch(`https://${hostname}/`, {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    // Any HTTP response over TLS means the certificate works.
    return res.status < 500 ? { ok: true, error: null } : { ok: false, error: `HTTPS check returned ${res.status}` };
  } catch (err) {
    return { ok: false, error: `HTTPS check failed: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/**
 * Connects a domain to a site. A root domain also gets `www`, which redirects
 * to the root; any other subdomain is added alone. Rolls back on partial failure.
 */
export async function connectDomain(siteId: string, input: string): Promise<DomainRow[]> {
  const check = normalizeCustomDomain(input, hostConfig());
  if (!check.ok) throw new DomainInputError(check.reason);
  const hostname = check.hostname;
  const db = supabaseAdmin();

  const { data: site, error: siteError } = await db.from("sites").select("id").eq("id", siteId).maybeSingle();
  if (siteError) throw new Error(`Site lookup failed: ${siteError.message}`);
  if (!site) throw new DomainInputError("Site not found.");
  // Checked here, before anything reaches Vercel, whoever calls this. The
  // database refuses domain rows for non-Pro owners as well.
  if (!(await ownerHasPro(siteId))) throw new DomainInputError("Custom domains are included with Pro.");

  const { data: existingPrimary, error: primaryError } = await db
    .from("domains")
    .select("hostname")
    .eq("site_id", siteId)
    .eq("role", "primary")
    .maybeSingle();
  if (primaryError) throw new Error(`Domain lookup failed: ${primaryError.message}`);
  if (existingPrimary) {
    throw new DomainInputError(`This site already uses ${existingPrimary.hostname}. Remove it first.`);
  }

  const isTaken = async (h: string) => {
    const { data, error } = await db.from("domains").select("id").eq("hostname", h).maybeSingle();
    if (error) throw new Error(`Domain lookup failed: ${error.message}`);
    return data !== null;
  };
  if (await isTaken(hostname)) throw new DomainInputError(`${hostname} is already connected to a site.`);

  // Only domains this call added are detached again on failure.
  const added: string[] = [];
  const rollback = async () => {
    for (const h of [...added].reverse()) await provider.remove(h).catch(() => undefined);
  };

  try {
    const root = await provider.add(hostname);
    added.push(hostname);
    const rows: Array<{ site_id: string; hostname: string; role: "primary" | "redirect" }> = [
      { site_id: siteId, hostname, role: "primary" },
    ];

    if (root.apexName === hostname) {
      const www = `www.${hostname}`;
      if (await isTaken(www)) throw new DomainInputError(`${www} is already connected to a site.`);
      await provider.add(www, { redirectTo: hostname });
      added.push(www);
      rows.push({ site_id: siteId, hostname: www, role: "redirect" });
    }

    const { error: insertError } = await db.from("domains").insert(rows);
    if (insertError) {
      if (insertError.code === "23505") throw new DomainInputError("That domain is already connected to a site.");
      if (insertError.code === "42501") throw new DomainInputError("Custom domains are included with Pro.");
      throw new Error(`Saving the domain failed: ${insertError.message}`);
    }
  } catch (err) {
    await rollback();
    throw err;
  }

  const results: DomainRow[] = [];
  for (const h of added) results.push(await refreshDomain(h));
  return results;
}

/**
 * Rechecks a domain with Vercel and updates its status. A domain becomes
 * `active` only when Vercel has verified it, DNS is configured, and HTTPS works.
 */
export async function refreshDomain(hostname: string): Promise<DomainRow> {
  const db = supabaseAdmin();
  const { data: row, error } = await db.from("domains").select(COLUMNS).eq("hostname", hostname).maybeSingle<DomainRow>();
  if (error) throw new Error(`Domain lookup failed: ${error.message}`);
  if (!row) throw new DomainInputError(`${hostname} is not connected to any site.`);
  if (row.status === "disabled") return row;

  let status: DomainStatus;
  let lastError: string | null = null;
  let records = row.dns_records;

  try {
    let state = await provider.getStatus(hostname);
    if (!state) {
      status = "error";
      lastError = "This domain was disconnected from our hosting. Remove it here and connect it again.";
      console.error("Domain check:", hostname, "is not attached to the Vercel project");
    } else {
      if (!state.verified) {
        const verification = await provider.verify(hostname);
        if (verification.verified) state = (await provider.getStatus(hostname)) ?? state;
        else if (verification.error) {
          lastError = "We can't see the TXT (verification) record yet.";
          console.info("Domain check:", hostname, "not verified:", verification.error);
        }
      }
      records = state.records;
      if (!state.verified) {
        status = "pending_verification";
      } else if (state.misconfigured) {
        status = "pending_dns";
        lastError = "DNS records are not pointing at us yet. DNS changes can take up to 48 hours.";
      } else if (state.redirect) {
        // Vercel serves this redirect itself (www to root). HTTPS is checked on the target.
        status = "active";
      } else {
        const https = await httpsReachable(hostname);
        status = https.ok ? "active" : "pending_dns";
        if (!https.ok) {
          lastError = "Your domain points to us. We're setting up its secure (https) certificate, which can take a little while.";
          console.info("Domain check:", hostname, https.error);
        }
      }
    }
  } catch (err) {
    // The customer sees this; the details go to the logs.
    status = "error";
    lastError = "We couldn't check this domain just now. We'll keep trying.";
    console.error("Domain check failed for", hostname, err instanceof Error ? err.message : err);
  }

  const { data: updated, error: updateError } = await db
    .from("domains")
    .update({ status, dns_records: records, last_checked_at: new Date().toISOString(), last_error: lastError })
    .eq("id", row.id)
    .select(COLUMNS)
    .single<DomainRow>();
  if (updateError) throw new Error(`Saving the domain status failed: ${updateError.message}`);
  return updated;
}

/**
 * Disconnects a domain. Removing the primary domain also removes its redirect
 * domains. Each domain is detached from Vercel first; if that fails, its
 * record is kept and the error is thrown.
 */
export async function disconnectDomain(hostname: string): Promise<string[]> {
  const db = supabaseAdmin();
  const { data: row, error } = await db.from("domains").select(COLUMNS).eq("hostname", hostname).maybeSingle<DomainRow>();
  if (error) throw new Error(`Domain lookup failed: ${error.message}`);
  if (!row) throw new DomainInputError(`${hostname} is not connected to any site.`);

  let targets: DomainRow[] = [row];
  if (row.role === "primary") {
    const { data: redirects, error: redirectError } = await db
      .from("domains")
      .select(COLUMNS)
      .eq("site_id", row.site_id)
      .eq("role", "redirect");
    if (redirectError) throw new Error(`Domain lookup failed: ${redirectError.message}`);
    // Redirects first: they point at the primary.
    targets = [...((redirects as DomainRow[] | null) ?? []), row];
  }

  const removed: string[] = [];
  for (const target of targets) {
    await provider.remove(target.hostname);
    const { error: deleteError } = await db.from("domains").delete().eq("id", target.id);
    if (deleteError) throw new Error(`Deleting ${target.hostname} failed: ${deleteError.message}`);
    removed.push(target.hostname);
  }
  return removed;
}

/**
 * Ends a domain's grace period after Pro ended: detaches it from Vercel and
 * marks it disabled. The record stays so the owner sees what happened. Throws
 * if Vercel can't be reached; the daily job tries again next time.
 */
export async function disableDomain(hostname: string): Promise<void> {
  await provider.remove(hostname);
  const { error } = await supabaseAdmin()
    .from("domains")
    .update({ status: "disabled", disable_after: null, last_error: DISABLED_MESSAGE, last_checked_at: new Date().toISOString() })
    .eq("hostname", hostname);
  if (error) throw new Error(`Disabling ${hostname} failed: ${error.message}`);
}
