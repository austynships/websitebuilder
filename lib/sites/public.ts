import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicEnv } from "@/lib/env/public";
import { classifyHost } from "@/lib/hosts";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseTheme, type Theme } from "./theme";

// The public renderer reads through this module only. It selects published
// fields only: never add a draft_* column to these selects.
const SITE_COLUMNS = "id, name, subdomain, status, published_at, published_theme";

type SiteRow = {
  id: string;
  name: string;
  subdomain: string;
  status: "active" | "suspended";
  published_at: string | null;
  published_theme: unknown;
};

export type PublicSite = {
  id: string;
  name: string;
  subdomain: string;
  theme: Theme;
  /** Host to use for canonical URLs: the active primary custom domain, else the subdomain. */
  canonicalHost: string;
};

export type HostResolution =
  | { type: "not_found" }
  | { type: "suspended" }
  | { type: "redirect"; host: string }
  | { type: "site"; site: PublicSite };

/** Host prerendered at build time; never a real site (".invalid" is a reserved TLD). */
export const BUILD_PLACEHOLDER_HOST = "build-placeholder.invalid";

export const siteTag = (siteId: string) => `site:${siteId}`;
export const hostTag = (host: string) => `host:${host}`;

/**
 * Finds the published site for a normalized host. Cached per host and tagged
 * `host:{host}` and `site:{siteId}`, so publish, unpublish, suspend and domain
 * changes can expire it. The 60-second revalidation is a backstop.
 */
export async function resolveHost(host: string): Promise<HostResolution> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag(hostTag(host));

  const env = publicEnv();
  const sitesRoot = env.NEXT_PUBLIC_SITES_ROOT;
  const target = classifyHost(host, { appHost: env.NEXT_PUBLIC_APP_HOST, sitesRoot });
  const db = supabaseAdmin();

  let site: SiteRow | null = null;
  let requestedViaRedirectDomain = false;

  if (target.kind === "subdomain") {
    const { data, error } = await db
      .from("sites")
      .select(SITE_COLUMNS)
      .eq("subdomain", target.subdomain)
      .maybeSingle<SiteRow>();
    if (error) throw new Error(`Site lookup failed: ${error.message}`);
    site = data;
  } else if (target.kind === "custom") {
    const { data, error } = await db
      .from("domains")
      .select(`role, site:sites!inner(${SITE_COLUMNS})`)
      .eq("hostname", target.host)
      .eq("status", "active")
      .maybeSingle<{ role: "primary" | "redirect"; site: SiteRow }>();
    if (error) throw new Error(`Domain lookup failed: ${error.message}`);
    site = data?.site ?? null;
    requestedViaRedirectDomain = data?.role === "redirect";
  } else {
    return { type: "not_found" };
  }

  if (!site) return { type: "not_found" };
  cacheTag(siteTag(site.id));
  if (site.status === "suspended") return { type: "suspended" };
  if (!site.published_at) return { type: "not_found" };

  const { data: primary, error } = await db
    .from("domains")
    .select("hostname")
    .eq("site_id", site.id)
    .eq("role", "primary")
    .eq("status", "active")
    .maybeSingle<{ hostname: string }>();
  if (error) throw new Error(`Primary domain lookup failed: ${error.message}`);

  const subdomainHost = `${site.subdomain}.${sitesRoot}`;
  const canonicalHost = primary?.hostname ?? subdomainHost;

  // The subdomain and any redirect domain send visitors to the active custom domain.
  if (canonicalHost !== host && (target.kind === "subdomain" || requestedViaRedirectDomain)) {
    return { type: "redirect", host: canonicalHost };
  }

  return {
    type: "site",
    site: {
      id: site.id,
      name: site.name,
      subdomain: site.subdomain,
      theme: parseTheme(site.published_theme),
      canonicalHost,
    },
  };
}
