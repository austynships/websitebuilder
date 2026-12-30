import { classifyHost, normalizeHost } from "@/lib/hosts";
import { publicEnv } from "@/lib/env/public";

// The landing page may be indexed; the app (login, dashboard, editor) may not.
export async function GET(request: Request) {
  const env = publicEnv();
  const target = classifyHost(normalizeHost(request.headers.get("host")), {
    appHost: env.NEXT_PUBLIC_APP_HOST,
    sitesRoot: env.NEXT_PUBLIC_SITES_ROOT,
    marketingHost: env.NEXT_PUBLIC_MARKETING_HOST,
  });
  const body = target.kind === "marketing" ? "User-agent: *\nAllow: /\n" : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
