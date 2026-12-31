import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it } from "vitest";

let proxyFn: typeof import("@/proxy").proxy;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_APP_HOST = "app.platform.com";
  process.env.NEXT_PUBLIC_SITES_ROOT = "sites.com";
  process.env.NEXT_PUBLIC_MARKETING_HOST = "platform.com";
  // Unreachable on purpose: with no auth cookie the session check never calls out.
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:9";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key";
  ({ proxy: proxyFn } = await import("@/proxy"));
});

function request(host: string, path = "/", headers: Record<string, string> = {}) {
  return new NextRequest(`https://${host}${path}`, { headers: { host, ...headers } });
}

const proxy = (host: string, path = "/", headers: Record<string, string> = {}) => proxyFn(request(host, path, headers));

const rewriteOf = (res: Response) => {
  const url = res.headers.get("x-middleware-rewrite");
  return url ? new URL(url).pathname : null;
};

describe("proxy", () => {
  it("serves public app routes on the app host, with frame protection", async () => {
    const res = await proxy("app.platform.com", "/login");
    expect(res.status).toBe(200);
    expect(rewriteOf(res)).toBeNull();
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });

  it("sends signed-out visitors from the dashboard to login, keeping where they were going", async () => {
    const res = await proxy("app.platform.com", "/dashboard/sites/abc?x=1");
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/dashboard/sites/abc?x=1");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });

  it("returns 404 for the internal /sites path on the app host", async () => {
    expect((await proxy("app.platform.com", "/sites")).status).toBe(404);
    expect((await proxy("app.platform.com", "/sites/demo.sites.com")).status).toBe(404);
  });

  it("rewrites subdomains and custom domains to the site renderer", async () => {
    expect(rewriteOf(await proxy("Demo.Sites.com:443", "/about"))).toBe("/sites/demo.sites.com/about");
    expect(rewriteOf(await proxy("joesplumbing.com.", "/"))).toBe("/sites/joesplumbing.com");
  });

  it("keeps dashboard and API routes unreachable on customer hosts", async () => {
    expect(rewriteOf(await proxy("demo.sites.com", "/dashboard"))).toContain("/sites/demo.sites.com/dashboard");
    expect(rewriteOf(await proxy("demo.sites.com", "/api/stripe/webhook"))).toContain("/sites/demo.sites.com/api/");
    expect(rewriteOf(await proxy("demo.sites.com", "/api/public/forms"))).toBeNull();
  });

  it("sets the site host header itself, ignoring any sent by the client", async () => {
    const res = await proxy("demo.sites.com", "/", { "x-site-host": "evil.com" });
    expect(res.headers.get("x-middleware-request-x-site-host")).toBe("demo.sites.com");
    const app = await proxy("app.platform.com", "/", { "x-site-host": "evil.com" });
    expect(app.headers.get("x-middleware-request-x-site-host")).toBeNull();
  });

  it("lets Vercel Cron reach cron routes on platform hosts only", async () => {
    for (const host of ["app.platform.com", "platform.com", "my-project.vercel.app"]) {
      const res = await proxy(host, "/api/cron/domains");
      expect(res.status, host).toBe(200);
      expect(rewriteOf(res), host).toBeNull();
      expect(res.headers.get("location"), host).toBeNull();
    }
    expect(rewriteOf(await proxy("demo.sites.com", "/api/cron/domains"))).toBe("/sites/demo.sites.com/api/cron/domains");
    expect(rewriteOf(await proxy("example.com", "/api/cron/domains"))).toBe("/sites/example.com/api/cron/domains");
  });

  it("returns 404 for invalid and reserved hosts", async () => {
    expect((await proxy("www.sites.com")).status).toBe(404);
    expect((await proxy("sites.com")).status).toBe(404);
  });

  it("serves the landing page and its icons on the marketing host", async () => {
    for (const path of ["/", "/icon-1tixr7.png", "/apple-icon-1tixr7.png"]) {
      const res = await proxy("platform.com", path);
      expect(res.status).toBe(200);
      expect(rewriteOf(res)).toBeNull();
    }
    expect((await proxy("platform.com")).headers.get("x-frame-options")).toBe("DENY");
  });

  it("redirects other marketing-host paths to the app host", async () => {
    const res = await proxy("platform.com", "/login?next=%2Fdashboard");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://app.platform.com/login?next=%2Fdashboard");
    expect((await proxy("platform.com", "/sites/demo.sites.com")).headers.get("location")).toBe(
      "https://app.platform.com/sites/demo.sites.com",
    );
  });
});
