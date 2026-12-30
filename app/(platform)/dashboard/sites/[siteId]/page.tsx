import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteSettings } from "@/components/dashboard/site-settings";
import { PublishButton, UnpublishButton } from "@/components/editor/publish-button";
import { siteUrl } from "@/lib/sites/urls";
import { Icon, ICON, SiteThumbnail, StatusBadge } from "@/components/dashboard/site-ui";
import { getSiteDetails, siteAddress, sitesRoot } from "@/lib/dashboard/data";
import { formatDate } from "@/lib/dashboard/format";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Site settings" };

export default function SiteSettingsPage({ params }: PageProps<"/dashboard/sites/[siteId]">) {
  return (
    <div className="space-y-8">
      <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-[#011B52]/60 hover:text-[#011B52] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6301]">
        <Icon d={ICON.arrowLeft} className="size-4" />
        All sites
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" aria-busy="true" aria-label="Loading site" />}>
        <SiteSettingsContent params={params} />
      </Suspense>
    </div>
  );
}

async function SiteSettingsContent({ params }: { params: Promise<{ siteId: string }> }) {
  const details = await getSiteDetails((await params).siteId);
  if (!details) notFound();
  const { site, pages, submissions, plan } = details;

  return (
    <>
      <header className="crd-rise flex flex-col gap-6 sm:flex-row sm:items-center">
        <SiteThumbnail name={site.name} theme={site.theme} className="h-28 w-44 shrink-0 rounded-2xl shadow-lg ring-1 ring-[#011B52]/10" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="crd-display truncate text-3xl font-extrabold">{site.name}</h1>
            <StatusBadge status={site.status} />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[#011B52]/65">
            <Icon d={ICON.globe} className="size-4" />
            {site.status === "published" ? (
              <a href={siteUrl(siteAddress(site))} target="_blank" rel="noopener" className="font-semibold underline hover:text-[#d14f00]">
                {siteAddress(site)}
              </a>
            ) : (
              siteAddress(site)
            )}
          </p>
          <p className="mt-1 text-sm text-[#011B52]/50">{site.publishedAt ? `Last published ${formatDate(site.publishedAt)}` : "Not published yet"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {site.status !== "suspended" && (
            <PublishButton
              siteId={site.id}
              label={site.status === "published" ? "Publish changes" : "Publish"}
              className="inline-flex items-center justify-center rounded-xl bg-[#FF6301] px-5 py-3 text-sm font-bold text-[#011B52] transition hover:bg-[#ff7a26] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52]"
            />
          )}
          <Link
            href={`/editor/${site.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#011B52] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0a2a6e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]"
          >
            <Icon d={ICON.pencil} className="size-4" />
            Edit site
          </Link>
        </div>
      </header>
      {site.status === "published" && (
        <div className="-mt-4 flex justify-end">
          <UnpublishButton siteId={site.id} className="text-sm font-semibold text-[#011B52]/60 underline hover:text-red-700" />
        </div>
      )}
      {site.status === "suspended" && (
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-900 ring-1 ring-red-200">
          This site has been suspended and isn&apos;t visible to visitors. Contact support if you think this is a mistake.
        </p>
      )}
      <SiteSettings site={site} pages={pages} submissions={submissions} sitesRoot={sitesRoot()} canUseCustomDomain={PLANS[plan].customDomains} />
    </>
  );
}
