import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { publicEnv } from "@/lib/env/public";
import { BUILD_PLACEHOLDER_HOST, resolveHost, type PublicSite } from "@/lib/sites/public";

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
  const path = `/${(slug ?? []).join("/")}`;
  const decoded = decodeURIComponent(host);
  if (decoded === BUILD_PLACEHOLDER_HOST) return { result: { type: "not_found" } as const, path };
  const result = await resolveHost(decoded);
  return { result, path };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { result, path } = await load(props);
  if (result.type !== "site") return {};
  const { site } = result;
  return {
    title: site.name,
    alternates: { canonical: `https://${site.canonicalHost}${path}` },
    openGraph: { title: site.name, url: `https://${site.canonicalHost}${path}`, type: "website" },
  };
}

export default async function SitePage(props: Props) {
  const { result, path } = await load(props);

  if (result.type === "redirect") redirect(`https://${result.host}${path}`);
  if (result.type !== "site") notFound();
  // Milestone 1 renders the home page only. Pages arrive in Milestone 2.
  if (path !== "/") notFound();

  return <PlainSite site={result.site} />;
}

function PlainSite({ site }: { site: PublicSite }) {
  const { NEXT_PUBLIC_APP_NAME: appName, NEXT_PUBLIC_APP_HOST: appHost } = publicEnv();
  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: site.theme.backgroundColor, color: "#111827" }}
    >
      <header className="px-6 py-5 text-white" style={{ backgroundColor: site.theme.primaryColor }}>
        <p className="text-xl font-semibold">{site.name}</p>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
        <h1 className="text-4xl font-bold">{site.name}</h1>
        <p className="mt-4 text-lg">This is a plain placeholder page. Blocks and the editor arrive in Milestone 3.</p>
      </main>
      <footer className="px-6 py-6 text-sm">
        <a className="underline" href={`https://${appHost}`}>
          Made with {appName}
        </a>
      </footer>
    </div>
  );
}
