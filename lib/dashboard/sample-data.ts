// SAMPLE DATA for the dashboard screens. Replaced by real queries once
// sign-in and the full schema land (rest of Milestone 2). Nothing here is
// read from or written to the database.

import type { PlanId } from "@/lib/plans";

export type DomainStatus = "pending_verification" | "pending_dns" | "active" | "error" | "disabled";

export type SampleSite = {
  id: string;
  name: string;
  subdomain: string;
  /** "draft" = never published. Suspended is set by admins only. */
  status: "published" | "draft" | "suspended";
  lastPublishedAt: string | null;
  hasUnpublishedChanges: boolean;
  template: string;
  theme: { primaryColor: string; backgroundColor: string; fontPair: string; radius: "none" | "small" | "large" };
  customDomain: { hostname: string; status: DomainStatus } | null;
  pages: { path: string; title: string }[];
  submissions: { id: string; name: string; email: string; message: string; receivedAt: string; read: boolean }[];
};

export const SAMPLE_USER = { name: "Jordan Rivera", email: "jordan@example.com", plan: "pro" as PlanId };

const PAGES = [
  { path: "/", title: "Home" },
  { path: "/services", title: "Services" },
  { path: "/about", title: "About" },
  { path: "/contact", title: "Contact" },
];

export const SAMPLE_SITES: SampleSite[] = [
  {
    id: "demo-plumbing",
    name: "Demo Plumbing Co.",
    subdomain: "demo",
    status: "published",
    lastPublishedAt: "2026-12-27T15:42:00Z",
    hasUnpublishedChanges: true,
    template: "Local Service Business",
    theme: { primaryColor: "#1d4ed8", backgroundColor: "#f8fafc", fontPair: "Modern", radius: "large" },
    customDomain: { hostname: "demoplumbing.com", status: "active" },
    pages: PAGES,
    submissions: [
      { id: "s1", name: "Sarah K.", email: "sarah@example.com", message: "Hi, my kitchen sink is leaking under the cabinet. Could someone come out this week?", receivedAt: "2026-12-28T09:14:00Z", read: false },
      { id: "s2", name: "Mike T.", email: "mike@example.com", message: "Looking for a quote to replace a water heater (50 gallon, gas).", receivedAt: "2026-12-27T18:02:00Z", read: false },
      { id: "s3", name: "Priya N.", email: "priya@example.com", message: "Do you do bathroom remodels or only repairs?", receivedAt: "2026-12-24T11:30:00Z", read: true },
    ],
  },
  {
    id: "acme-roofing",
    name: "Acme Roofing",
    subdomain: "acme",
    status: "published",
    lastPublishedAt: "2026-12-20T10:05:00Z",
    hasUnpublishedChanges: false,
    template: "Local Service Business",
    theme: { primaryColor: "#b91c1c", backgroundColor: "#fff7ed", fontPair: "Classic", radius: "small" },
    customDomain: { hostname: "acmeroofing.co", status: "pending_dns" },
    pages: PAGES,
    submissions: [
      { id: "s4", name: "Dan W.", email: "dan@example.com", message: "Storm damage on the north side of the roof. Do you work with insurance?", receivedAt: "2026-12-26T16:45:00Z", read: true },
    ],
  },
  {
    id: "green-leaf",
    name: "Green Leaf Landscaping",
    subdomain: "greenleaf",
    status: "draft",
    lastPublishedAt: null,
    hasUnpublishedChanges: true,
    template: "Local Service Business",
    theme: { primaryColor: "#15803d", backgroundColor: "#f7fee7", fontPair: "Friendly", radius: "large" },
    customDomain: null,
    pages: PAGES.slice(0, 2),
    submissions: [],
  },
];

/** Subdomains the sample "availability check" treats as taken. */
export const SAMPLE_TAKEN_SUBDOMAINS = new Set([...SAMPLE_SITES.map((s) => s.subdomain), "bestplumber", "joes-pizza"]);

export function getSampleSite(id: string): SampleSite | undefined {
  return SAMPLE_SITES.find((s) => s.id === id);
}

/** Root for free addresses, e.g. "clickrockets.com". */
export const SITES_ROOT = process.env.NEXT_PUBLIC_SITES_ROOT || "clickrockets.com";

export function siteAddress(site: Pick<SampleSite, "subdomain" | "customDomain">): string {
  if (site.customDomain?.status === "active") return site.customDomain.hostname;
  return `${site.subdomain}.${SITES_ROOT}`;
}

/** Fixed-format date, identical on server and client (no "x minutes ago" drift). */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(iso)) + " UTC";
}
