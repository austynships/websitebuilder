/** Plan limits (PRD 8.2). The one place to change how many sites each plan allows. */
export const PLANS = {
  free: { name: "Free", maxSites: 1, customDomains: false },
  pro: { name: "Pro", maxSites: 5, customDomains: true },
} as const;

export type PlanId = keyof typeof PLANS;

export function canCreateSite(plan: PlanId, siteCount: number): boolean {
  return siteCount < PLANS[plan].maxSites;
}
