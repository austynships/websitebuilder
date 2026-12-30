import { BUILD_PLACEHOLDER_HOST, getPublishedPaths, resolveHost } from "@/lib/sites/public";
import { siteUrl } from "@/lib/sites/urls";

const xmlEscape = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_req: Request, { params }: RouteContext<"/sites/[host]/sitemap.xml">) {
  const host = decodeURIComponent((await params).host);
  const result = host === BUILD_PLACEHOLDER_HOST ? null : await resolveHost(host);
  if (result?.type === "redirect") return Response.redirect(siteUrl(result.host, "/sitemap.xml"), 307);
  if (result?.type !== "site") return new Response("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });

  const pages = await getPublishedPaths(result.site.id);
  const urls = pages
    .map((p) => `  <url><loc>${xmlEscape(siteUrl(result.site.canonicalHost, p.path))}</loc><lastmod>${p.publishedAt.slice(0, 10)}</lastmod></url>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
}
