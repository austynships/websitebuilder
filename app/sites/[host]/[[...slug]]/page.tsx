import { Render } from "@puckeditor/core/rsc";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { renderConfig, type BlockProps, type SiteMetadata } from "@/components/blocks/render-config";
import { publicEnv } from "@/lib/env/public";
import { getImageUrl } from "@/lib/images/url";
import { BUILD_PLACEHOLDER_HOST, getPublishedPage, resolveHost, type PublishedPage } from "@/lib/sites/public";
import { siteUrl } from "@/lib/sites/urls";
import type { Data } from "@puckeditor/core";

// Every customer page is served from static output, generated on the first
// request for a new host and kept until its cache tags expire. Rendering the
// whole route before responding also means notFound() returns a real 404.
export const ensureStatic = "navigation";
// Reading params before any Suspense boundary is deliberate: it makes the
// response wait for the lookup so unknown hosts get a real 404 status.
export const instant = false;

type Props = PageProps<"/sites/[host]/[[...slug]]">;

// ensureStatic requires at least one complete parameter set. This placeholder
// never matches a real site, so the build needs no database access.
// It returns before any environment or database access, so the build needs neither.
export async function generateStaticParams() {
  return [{ host: BUILD_PLACEHOLDER_HOST, slug: [] as string[] }];
}

async function load(props: Props) {
  const { host, slug } = await props.params;
  const path = `/${(slug ?? []).map(decodeURIComponent).join("/")}`;
  const decoded = decodeURIComponent(host);
  if (decoded === BUILD_PLACEHOLDER_HOST) return { result: { type: "not_found" } as const, path, page: null };
  const result = await resolveHost(decoded);
  const page = result.type === "site" ? await getPublishedPage(result.site.id, path) : null;
  return { result, path, page };
}

/** The first image on the page, for link previews. */
function shareImage(page: PublishedPage): string | undefined {
  for (const block of page.data.content) {
    const url = getImageUrl(block.props.image ?? block.props.logo);
    if (url) return url;
  }
  return undefined;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { result, path, page } = await load(props);
  if (result.type !== "site" || !page) return { robots: { index: false } };
  const { site } = result;
  const title = path === "/" ? site.name : `${page.title || site.name} · ${site.name}`;
  const url = siteUrl(site.canonicalHost, path);
  const image = shareImage(page);
  return {
    title,
    description: page.description || undefined,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: page.description || undefined,
      url,
      siteName: site.name,
      type: "website",
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description: page.description || undefined },
  };
}

export default async function SitePage(props: Props) {
  const { result, path, page } = await load(props);

  if (result.type === "redirect") redirect(siteUrl(result.host, path));
  if (result.type !== "site" || !page) notFound();

  const metadata: SiteMetadata = { theme: result.site.theme };
  const { NEXT_PUBLIC_APP_NAME: appName, NEXT_PUBLIC_MARKETING_HOST: marketingHost, NEXT_PUBLIC_APP_HOST: appHost } = publicEnv();
  return (
    <>
      <Render config={renderConfig} data={page.data as unknown as Data<BlockProps>} metadata={metadata} />
      {result.site.showBadge && (
        <p className="bg-white py-3 text-center text-xs text-slate-600">
          <a href={siteUrl(marketingHost ?? appHost)} target="_blank" rel="noopener" className="underline hover:text-slate-900">
            Made with {appName}
          </a>
        </p>
      )}
    </>
  );
}
