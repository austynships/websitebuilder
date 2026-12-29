import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteSettings } from "@/components/dashboard/site-settings";
import { Icon, ICON, SiteThumbnail, StatusBadge } from "@/components/dashboard/site-ui";
import { formatDate, getSampleSite, SAMPLE_SITES, SAMPLE_USER, siteAddress, SITES_ROOT } from "@/lib/dashboard/sample-data";
import { PLANS } from "@/lib/plans";

export const instant = false;

export function generateStaticParams() {
  return SAMPLE_SITES.map((s) => ({ siteId: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/dashboard/sites/[siteId]">): Promise<Metadata> {
  const site = getSampleSite((await params).siteId);
  return { title: site ? `${site.name} settings` : "Site not found" };
}

export default async function SiteSettingsPage({ params }: PageProps<"/dashboard/sites/[siteId]">) {
  const site = getSampleSite((await params).siteId);
  if (!site) notFound();

  return (
    <div className="space-y-8">
      <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-[#011B52]/60 hover:text-[#011B52] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6301]">
        <Icon d={ICON.arrowLeft} className="size-4" />
        All sites
      </Link>

      <header className="crd-rise flex flex-col gap-6 sm:flex-row sm:items-center">
        <SiteThumbnail site={site} className="h-28 w-44 shrink-0 rounded-2xl shadow-lg ring-1 ring-[#011B52]/10" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="crd-display truncate text-3xl font-extrabold">{site.name}</h1>
            <StatusBadge status={site.status} />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[#011B52]/65">
            <Icon d={ICON.globe} className="size-4" />
            {siteAddress(site)}
          </p>
          <p className="mt-1 text-sm text-[#011B52]/50">
            {site.lastPublishedAt ? `Last published ${formatDate(site.lastPublishedAt)}` : "Not published yet"} · {site.template} template
          </p>
        </div>
        <span
          aria-disabled="true"
          title="The editor arrives in the next milestone"
          className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#011B52] px-5 py-3 text-sm font-bold text-white opacity-90"
        >
          <Icon d={ICON.pencil} className="size-4" />
          Edit site
        </span>
      </header>

      <SiteSettings site={site} sitesRoot={SITES_ROOT} canUseCustomDomain={PLANS[SAMPLE_USER.plan].customDomains} />
    </div>
  );
}
