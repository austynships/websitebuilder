import { BUILD_PLACEHOLDER_HOST, resolveHost } from "@/lib/sites/public";
import { siteUrl } from "@/lib/sites/urls";

export async function GET(_req: Request, { params }: RouteContext<"/sites/[host]/robots.txt">) {
  const host = decodeURIComponent((await params).host);
  const result = host === BUILD_PLACEHOLDER_HOST ? null : await resolveHost(host);
  const body =
    result?.type === "site"
      ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl(result.site.canonicalHost, "/sitemap.xml")}\n`
      : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
