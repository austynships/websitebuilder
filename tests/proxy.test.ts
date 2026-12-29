import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it } from "vitest";

let proxy: typeof import("@/proxy").proxy;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_APP_HOST = "app.platform.com";
  process.env.NEXT_PUBLIC_SITES_ROOT = "sites.com";
  process.env.NEXT_PUBLIC_MARKETING_HOST = "platform.com";
  ({ proxy } = await import("@/proxy"));
});

function request(host: string, path = "/", headers: Record<string, string> = {}) {
  return new NextRequest(`https://${host}${path}`, { headers: { host, ...headers } });
}

const rewriteOf = (res: Response) => {
  const url = res.headers.get("x-middleware-rewrite");
  return url ? new URL(url).pathname : null;
};

describe("proxy", () => {
  it("serves app routes on the app host, with frame protection", () => {
    const res = proxy(request("app.platform.com", "/dashboard"));
    expect(res.status).toBe(200);
    expect(rewriteOf(res)).toBeNull();
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });

  it("returns 404 for the internal /sites path on the app host", () => {
    expect(proxy(request("app.platform.com", "/sites")).status).toBe(404);
    expect(proxy(request("app.platform.com", "/sites/demo.sites.com")).status).toBe(404);
  });

  it("rewrites subdomains and custom domains to the site renderer", () => {
    expect(rewriteOf(proxy(request("Demo.Sites.com:443", "/about")))).toBe("/sites/demo.sites.com/about");
    expect(rewriteOf(proxy(request("joesplumbing.com.", "/")))).toBe("/sites/joesplumbing.com");
  });

  it("keeps dashboard and API routes unreachable on customer hosts", () => {
    expect(rewriteOf(proxy(request("demo.sites.com", "/dashboard")))).toContain("/sites/demo.sites.com/dashboard");
    expect(rewriteOf(proxy(request("demo.sites.com", "/api/stripe/webhook")))).toContain("/sites/demo.sites.com/api/");
    expect(rewriteOf(proxy(request("demo.sites.com", "/api/public/forms")))).toBeNull();
  });

  it("sets the site host header itself, ignoring any sent by the client", () => {
    const res = proxy(request("demo.sites.com", "/", { "x-site-host": "evil.com" }));
    expect(res.headers.get("x-middleware-request-x-site-host")).toBe("demo.sites.com");
    const app = proxy(request("app.platform.com", "/", { "x-site-host": "evil.com" }));
    expect(app.headers.get("x-middleware-request-x-site-host")).toBeNull();
  });

  it("returns 404 for invalid and reserved hosts", () => {
    expect(proxy(request("www.sites.com")).status).toBe(404);
    expect(proxy(request("sites.com")).status).toBe(404);
  });

  it("serves the landing page and its icons on the marketing host", () => {
    for (const path of ["/", "/icon-1tixr7.png", "/apple-icon-1tixr7.png"]) {
      const res = proxy(request("platform.com", path));
      expect(res.status).toBe(200);
      expect(rewriteOf(res)).toBeNull();
    }
    expect(proxy(request("platform.com")).headers.get("x-frame-options")).toBe("DENY");
  });

  it("redirects other marketing-host paths to the app host", () => {
    const res = proxy(request("platform.com", "/login?next=%2Fdashboard"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://app.platform.com/login?next=%2Fdashboard");
    expect(proxy(request("platform.com", "/sites/demo.sites.com")).headers.get("location")).toBe(
      "https://app.platform.com/sites/demo.sites.com",
    );
  });
});
