import { NextResponse, type NextRequest } from "next/server";
import {
  SITE_HOST_HEADER,
  SITES_PREFIX,
  classifyHost,
  isCronPath,
  isCustomerPassthrough,
  isMarketingPath,
  normalizeHost,
  siteRewritePath,
} from "@/lib/hosts";
import { carryOver, updateSession } from "@/lib/supabase/proxy";

// Routing, plus the session refresh Supabase needs on the app host. This is
// not a security boundary: pages and actions check the user themselves. It
// never queries the database; site lookup happens in a cached server function.

/** App paths that need a signed-in user. */
function isProtected(pathname: string): boolean {
  return ["/dashboard", "/editor", "/preview"].some((root) => pathname === root || pathname.startsWith(`${root}/`));
}

/** Sign-in pages that signed-in users skip. */
const AUTH_PAGES = new Set(["/login", "/signup"]);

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

export async function proxy(request: NextRequest) {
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

  // Vercel Cron calls the production deployment, whose host may be the
  // marketing host or *.vercel.app rather than the app host. Cron routes check
  // CRON_SECRET themselves. Never on customer hosts (they can't be *.vercel.app).
  if (isCronPath(pathname) && (target.kind === "app" || target.kind === "marketing" || host?.endsWith(".vercel.app"))) {
    return withBaseHeaders(NextResponse.next({ request: { headers } }));
  }

  switch (target.kind) {
    case "invalid":
      return notFound();

    case "app": {
      if (pathname === SITES_PREFIX || pathname.startsWith(`${SITES_PREFIX}/`)) return notFound();
      const { response, signedIn } = await updateSession(request, headers);
      if (!signedIn && isProtected(pathname)) {
        const login = new URL("/login", request.url);
        login.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
        return withPlatformHeaders(carryOver(response, NextResponse.redirect(login)));
      }
      if (signedIn && AUTH_PAGES.has(pathname)) {
        return withPlatformHeaders(carryOver(response, NextResponse.redirect(new URL("/dashboard", request.url))));
      }
      return withPlatformHeaders(response);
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
