import type { Metadata } from "next";
import Link from "next/link";
import { CreateSiteDialog } from "@/components/dashboard/create-site-dialog";
import { DomainStatusText, Icon, ICON, SiteThumbnail, StatusBadge } from "@/components/dashboard/site-ui";
import {
  formatDate,
  formatDateTime,
  SAMPLE_SITES,
  SAMPLE_TAKEN_SUBDOMAINS,
  SAMPLE_USER,
  siteAddress,
  SITES_ROOT,
} from "@/lib/dashboard/sample-data";
import { canCreateSite, PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Sites" };

export default function DashboardPage() {
  const sites = SAMPLE_SITES;
  const plan = PLANS[SAMPLE_USER.plan];
  const canCreate = canCreateSite(SAMPLE_USER.plan, sites.length);
  const limitMessage = `Your ${plan.name} plan includes ${plan.maxSites} site${plan.maxSites === 1 ? "" : "s"}.`;
  const live = sites.filter((s) => s.status === "published").length;
  const unread = sites.flatMap((s) => s.submissions.filter((m) => !m.read)).length;
  const domains = sites.filter((s) => s.customDomain?.status === "active").length;
  const recent = sites
    .flatMap((s) => s.submissions.map((m) => ({ ...m, site: s })))
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
    .slice(0, 4);
  const firstName = SAMPLE_USER.name.split(" ")[0];

  const stats = [
    { label: "Sites", value: `${sites.length}`, sub: `of ${plan.maxSites} on ${plan.name}`, icon: ICON.globe },
    { label: "Live sites", value: `${live}`, sub: `${sites.length - live} in draft`, icon: ICON.rocket },
    { label: "New enquiries", value: `${unread}`, sub: "unread messages", icon: ICON.inbox },
    { label: "Custom domains", value: `${domains}`, sub: "connected", icon: ICON.globe },
  ];

  const createProps = {
    sitesRoot: SITES_ROOT,
    takenSubdomains: [...SAMPLE_TAKEN_SUBDOMAINS],
    canCreate,
    limitMessage,
  };

  return (
    <div className="space-y-10">
      {/* Welcome */}
      <section className="crd-hero crd-rise relative overflow-hidden rounded-3xl px-6 py-8 text-white shadow-xl shadow-[#011B52]/20 sm:px-10 sm:py-10">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#ffb27f]">Mission control</p>
            <h1 className="crd-display mt-1 text-3xl font-extrabold sm:text-4xl">Welcome back, {firstName} 👋</h1>
            <p className="mt-2 max-w-lg text-white/70">
              {unread > 0
                ? `You have ${unread} new ${unread === 1 ? "enquiry" : "enquiries"} waiting. Here's how your sites are doing.`
                : "Here's how your sites are doing."}
            </p>
          </div>
          <CreateSiteDialog {...createProps} />
        </div>

        <dl className="relative mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-white/6 p-4 backdrop-blur">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/60">
                <Icon d={s.icon} className="size-4 text-[#FF6301]" />
                {s.label}
              </dt>
              <dd className="mt-2">
                <span className="crd-display text-3xl font-extrabold">{s.value}</span>
                <span className="ml-2 text-sm text-white/55">{s.sub}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Sites */}
      <section aria-labelledby="sites-title">
        <div className="mb-5 flex items-end justify-between">
          <h2 id="sites-title" className="crd-display text-2xl font-extrabold">
            Your sites
          </h2>
          <p className="text-sm text-[#011B52]/60">
            {sites.length} of {plan.maxSites} sites
          </p>
        </div>

        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {sites.map((site, i) => (
            <li key={site.id} className="crd-card crd-rise flex flex-col overflow-hidden rounded-3xl border border-[#011B52]/8 bg-white shadow-sm" style={{ ["--i" as string]: i + 1 }}>
              <Link href={`/dashboard/sites/${site.id}`} className="group relative block focus-visible:outline-none" aria-label={`${site.name} settings`}>
                <SiteThumbnail site={site} className="h-40 border-b border-[#011B52]/8" />
                <span className="absolute right-3 top-3">
                  <StatusBadge status={site.status} />
                </span>
                <span className="pointer-events-none absolute inset-0 ring-[#FF6301] ring-inset group-focus-visible:ring-4" />
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="crd-display truncate text-lg font-bold">
                  <Link href={`/dashboard/sites/${site.id}`} className="hover:text-[#d14f00] focus-visible:outline-none">
                    {site.name}
                  </Link>
                </h3>
                <p className="mt-0.5 mb-4 flex items-center gap-1.5 truncate text-sm text-[#011B52]/65">
                  <Icon d={ICON.globe} className="size-4 shrink-0" />
                  <span className="truncate">{siteAddress(site)}</span>
                </p>
                {site.customDomain && site.customDomain.status !== "active" && (
                  <p className="mt-1 text-xs">
                    <span className="text-[#011B52]/55">{site.customDomain.hostname} · </span>
                    <DomainStatusText status={site.customDomain.status} />
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between border-t border-[#011B52]/8 pt-4 text-xs text-[#011B52]/60">
                  <span>
                    {site.lastPublishedAt ? `Published ${formatDate(site.lastPublishedAt)}` : "Never published"}
                    {site.hasUnpublishedChanges && site.lastPublishedAt && (
                      <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">Unpublished changes</span>
                    )}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <span
                    aria-disabled="true"
                    title="The editor arrives in the next milestone"
                    className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-[#011B52] px-3 py-2.5 text-sm font-semibold text-white opacity-90"
                  >
                    <Icon d={ICON.pencil} className="size-4" />
                    Edit site
                  </span>
                  <Link
                    href={`/dashboard/sites/${site.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#011B52]/12 px-3 py-2.5 text-sm font-semibold transition hover:border-[#FF6301] hover:text-[#d14f00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]"
                  >
                    <Icon d={ICON.cog} className="size-4" />
                    Settings
                  </Link>
                </div>
              </div>
            </li>
          ))}
          <li className="crd-rise" style={{ ["--i" as string]: sites.length + 1 }}>
            <CreateSiteDialog {...createProps} variant="card" />
          </li>
        </ul>
      </section>

      {/* Recent enquiries */}
      <section aria-labelledby="enquiries-title">
        <h2 id="enquiries-title" className="crd-display mb-5 text-2xl font-extrabold">
          Recent enquiries
        </h2>
        {recent.length === 0 ? (
          <p className="rounded-3xl border border-[#011B52]/8 bg-white p-8 text-center text-[#011B52]/60">
            No enquiries yet. They&apos;ll show up here when visitors use your contact forms.
          </p>
        ) : (
          <ul className="divide-y divide-[#011B52]/8 overflow-hidden rounded-3xl border border-[#011B52]/8 bg-white shadow-sm">
            {recent.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/dashboard/sites/${m.site.id}#submissions`}
                  className="flex items-start gap-4 px-5 py-4 transition hover:bg-[#f4f6fb] focus-visible:bg-[#f4f6fb] focus-visible:outline-none"
                >
                  <span aria-hidden="true" className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: m.site.theme.primaryColor }}>
                    {m.name[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold">{m.name}</span>
                      {!m.read && <span className="rounded-full bg-[#FF6301] px-2 py-0.5 text-[10px] font-bold uppercase text-[#011B52]">New</span>}
                      <span className="text-xs text-[#011B52]/50">via {m.site.name}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-[#011B52]/70">{m.message}</span>
                  </span>
                  <span className="hidden shrink-0 text-xs text-[#011B52]/50 sm:block">{formatDateTime(m.receivedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
