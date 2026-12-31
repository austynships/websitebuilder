/** Plan limits (PRD 8.2). The one place to change how many sites each plan allows. */
export const PLANS = {
  free: { name: "Free", maxSites: 1, customDomains: false },
  pro: { name: "Pro", maxSites: 5, customDomains: true },
} as const;

export type PlanId = keyof typeof PLANS;

export function canCreateSite(plan: PlanId, siteCount: number): boolean {
  return siteCount < PLANS[plan].maxSites;
}

/**
 * Stripe statuses that keep Pro features on. past_due stays Pro while Stripe
 * retries the payment. Keep in step with public.has_pro_access() in the database.
 */
export const PRO_ACCESS_STATUSES = ["active", "trialing", "past_due"] as const;

/** Days a custom domain keeps working after Pro ends (PRD 8.9). */
export const DOMAIN_GRACE_DAYS = 7;

export function hasProAccess(plan: string | null | undefined, status: string | null | undefined): boolean {
  return plan === "pro" && (PRO_ACCESS_STATUSES as readonly string[]).includes(status ?? "");
}

export function planOf(row: { plan: string; status: string } | null | undefined): PlanId {
  return hasProAccess(row?.plan, row?.status) ? "pro" : "free";
}
