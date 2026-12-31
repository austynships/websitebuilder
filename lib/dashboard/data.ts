import "server-only";
import { requireUser, type CurrentUser } from "@/lib/auth/session";
import { toDomainView, type DomainStatus, type DomainView } from "@/lib/domains/view";
import { PLANS, planOf, type PlanId } from "@/lib/plans";
import { parseTheme, type Theme } from "@/lib/sites/theme";
import { createClient } from "@/lib/supabase/server";

// Dashboard reads. Every query uses the signed-in user's client, so RLS
// limits results to their own rows even if a check here were wrong.

export type { DomainStatus };

export type DashboardSite = {
  id: string;
  name: string;
  subdomain: string;
  status: "published" | "draft" | "suspended";
  publishedAt: string | null;
  theme: Theme;
  primaryDomain: { hostname: string; status: DomainStatus; records: DnsRecordView[]; lastError: string | null } | null;
  /** All custom domains: the primary and its www redirect. */
  domains: DomainView[];
};

export type DnsRecordView = { type: string; name: string; value: string };

export type Submission = {
  id: string;
  siteId: string;
  pagePath: string;
  createdAt: string;
  read: boolean;
  name: string;
  email: string;
  message: string;
  /** Any other fields the visitor sent. */
  extra: [string, string][];
};

export type SitePage = { id: string; path: string; title: string };

type SiteRow = {
  id: string;
  name: string;
  subdomain: string;
  status: "active" | "suspended";
  published_at: string | null;
  draft_theme: unknown;
  domains: { hostname: string; role: string; status: DomainStatus; dns_records: unknown; last_error: string | null; last_checked_at: string | null; disable_after: string | null }[] | null;
};

const SITE_SELECT = "id, name, subdomain, status, published_at, draft_theme, domains(hostname, role, status, dns_records, last_error, last_checked_at, disable_after)";

function toSite(row: SiteRow): DashboardSite {
  const primary = row.domains?.find((d) => d.role === "primary") ?? null;
  return {
    id: row.id,
    name: row.name,
    subdomain: row.subdomain,
    status: row.status === "suspended" ? "suspended" : row.published_at ? "published" : "draft",
    publishedAt: row.published_at,
    theme: parseTheme(row.draft_theme),
    primaryDomain: primary
      ? { hostname: primary.hostname, status: primary.status, records: toRecords(primary.dns_records), lastError: primary.last_error }
      : null,
    domains: (row.domains ?? []).map(toDomainView),
  };
}

function toRecords(value: unknown): DnsRecordView[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => ({ type: String(r.type ?? ""), name: String(r.name ?? ""), value: String(r.value ?? "") }))
    .filter((r) => r.type && r.value);
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

function toSubmission(row: { id: string; site_id: string; page_path: string; created_at: string; read_at: string | null; data: unknown }): Submission {
  const data = row.data && typeof row.data === "object" ? (row.data as Record<string, unknown>) : {};
  const known = new Set(["name", "email", "message"]);
  return {
    id: row.id,
    siteId: row.site_id,
    pagePath: row.page_path,
    createdAt: row.created_at,
    read: row.read_at !== null,
    name: str(data.name) || "Website visitor",
    email: str(data.email),
    message: str(data.message),
    extra: Object.entries(data)
      .filter(([k]) => !known.has(k))
      .map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)] as [string, string]),
  };
}

export async function getPlan(user: CurrentUser): Promise<PlanId> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("subscriptions").select("plan, status").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`Plan lookup failed: ${error.message}`);
  // Stripe webhooks keep this row current; anything without Pro access is Free.
  return planOf(data);
}

export async function getOverview() {
  const user = await requireUser();
  const supabase = await createClient();
  const [sites, unread, recent, plan] = await Promise.all([
    supabase.from("sites").select(SITE_SELECT).order("created_at", { ascending: true }),
    supabase.from("form_submissions").select("site_id").is("read_at", null).eq("is_spam", false),
    supabase
      .from("form_submissions")
      .select("id, site_id, page_path, created_at, read_at, data")
      .eq("is_spam", false)
      .order("created_at", { ascending: false })
      .limit(5),
    getPlan(user),
  ]);
  for (const r of [sites, unread, recent]) if (r.error) throw new Error(`Dashboard query failed: ${r.error.message}`);

  return {
    user,
    plan,
    limits: PLANS[plan],
    sites: ((sites.data ?? []) as SiteRow[]).map(toSite),
    unreadBySite: (unread.data ?? []).reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.site_id]: (acc[r.site_id] ?? 0) + 1 }), {}),
    recent: (recent.data ?? []).map(toSubmission),
  };
}

export type BillingInfo = {
  plan: PlanId;
  /** Stripe status, or "inactive" when there has never been a subscription. */
  status: string;
  renewsOn: string | null;
  cancelsOn: string | null;
  hasCustomer: boolean;
  /** Earliest date a custom domain is disconnected because Pro ended. */
  domainsEnd: string | null;
};

/** The signed-in user's billing state, as the webhooks last recorded it. */
export async function getBilling(): Promise<BillingInfo> {
  const user = await requireUser();
  const supabase = await createClient();
  const [sub, domains] = await Promise.all([
    supabase.from("subscriptions").select("plan, status, current_period_end, cancel_at, stripe_customer_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("domains").select("disable_after").not("disable_after", "is", null).order("disable_after").limit(1),
  ]);
  if (sub.error) throw new Error(`Billing lookup failed: ${sub.error.message}`);
  if (domains.error) throw new Error(`Billing lookup failed: ${domains.error.message}`);
  const row = sub.data as { plan: string; status: string; current_period_end: string | null; cancel_at: string | null; stripe_customer_id: string | null } | null;
  return {
    plan: planOf(row),
    status: row?.status ?? "inactive",
    renewsOn: row?.current_period_end ?? null,
    cancelsOn: row?.cancel_at ?? null,
    hasCustomer: !!row?.stripe_customer_id,
    domainsEnd: (domains.data?.[0] as { disable_after: string } | undefined)?.disable_after ?? null,
  };
}

/** One site with everything the settings screen needs, or null if it isn't the user's. */
export async function getSiteDetails(siteId: string) {
  const user = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return null;
  const supabase = await createClient();
  const [site, pages, submissions, plan] = await Promise.all([
    supabase.from("sites").select(SITE_SELECT).eq("id", siteId).maybeSingle(),
    supabase.from("pages").select("id, path, title").eq("site_id", siteId).is("deleted_at", null).order("sort_order"),
    supabase
      .from("form_submissions")
      .select("id, site_id, page_path, created_at, read_at, data")
      .eq("site_id", siteId)
      .eq("is_spam", false)
      .order("created_at", { ascending: false })
      .limit(200),
    getPlan(user),
  ]);
  for (const r of [site, pages, submissions]) if (r.error) throw new Error(`Site query failed: ${r.error.message}`);
  if (!site.data) return null;
  return {
    user,
    plan,
    site: toSite(site.data as SiteRow),
    pages: (pages.data ?? []) as SitePage[],
    submissions: (submissions.data ?? []).map(toSubmission),
  };
}

/** Free address root, e.g. "clickrockets.com". */
export function sitesRoot(): string {
  return process.env.NEXT_PUBLIC_SITES_ROOT || "clickrockets.com";
}

export function siteAddress(site: Pick<DashboardSite, "subdomain" | "primaryDomain">): string {
  if (site.primaryDomain?.status === "active") return site.primaryDomain.hostname;
  return `${site.subdomain}.${sitesRoot()}`;
}
