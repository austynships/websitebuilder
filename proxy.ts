import { NextResponse, type NextRequest } from "next/server";
import {
  SITE_HOST_HEADER,
  SITES_PREFIX,
  classifyHost,
  isCustomerPassthrough,
  isMarketingPath,
  normalizeHost,
  siteRewritePath,
} from "@/lib/hosts";

// Routing only. This is not a security boundary, and it never touches the
// database: site lookup happens in a cached server function in the page.

function notFound(): NextResponse {
  return new NextResponse("Not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
  });
}

function withBaseHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return res;
}

/** Headers for pages we own (app and marketing hosts). */
function withPlatformHeaders(res: NextResponse): NextResponse {
  // A full Content Security Policy is added with the dashboard in Milestone 2.
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
  return withBaseHeaders(res);
}

export function proxy(request: NextRequest) {
  const host = normalizeHost(request.headers.get("host"));
  const target = classifyHost(host, {
    appHost: process.env.NEXT_PUBLIC_APP_HOST ?? "",
    sitesRoot: process.env.NEXT_PUBLIC_SITES_ROOT ?? "",
    marketingHost: process.env.NEXT_PUBLIC_MARKETING_HOST || undefined,
  });
  const { pathname } = request.nextUrl;

  // Never trust a client-supplied value for this header.
  const headers = new Headers(request.headers);
  headers.delete(SITE_HOST_HEADER);

  switch (target.kind) {
    case "invalid":
      return notFound();

    case "app": {
      if (pathname === SITES_PREFIX || pathname.startsWith(`${SITES_PREFIX}/`)) return notFound();
      return withPlatformHeaders(NextResponse.next({ request: { headers } }));
    }

    case "marketing": {
      if (isMarketingPath(pathname)) {
        return withPlatformHeaders(NextResponse.next({ request: { headers } }));
      }
      const url = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, `${request.nextUrl.protocol}//${process.env.NEXT_PUBLIC_APP_HOST}`);
      return withBaseHeaders(NextResponse.redirect(url, 307));
    }

    case "subdomain":
    case "custom": {
      if (isCustomerPassthrough(pathname)) {
        return withBaseHeaders(NextResponse.next({ request: { headers } }));
      }
      headers.set(SITE_HOST_HEADER, target.host);
      const url = request.nextUrl.clone();
      url.pathname = siteRewritePath(target.host, pathname);
      return withBaseHeaders(NextResponse.rewrite(url, { request: { headers } }));
    }
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
