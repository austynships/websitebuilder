import { describe, expect, it } from "vitest";
import { classifyHost, isCustomerPassthrough, isMarketingPath, normalizeHost, siteRewritePath } from "@/lib/hosts";

const config = { appHost: "app.platform.com", sitesRoot: "sites.com" };

describe("normalizeHost", () => {
  it.each([
    ["Demo.Sites.COM", "demo.sites.com"],
    ["demo.sites.com:443", "demo.sites.com"],
    ["demo.sites.com.", "demo.sites.com"],
    ["  Example.com.:8080 ", "example.com"],
    ["[::1]:3000", "[::1]"],
    ["", null],
    [null, null],
    [":3000", null],
  ])("%s -> %s", (input, expected) => {
    expect(normalizeHost(input)).toBe(expected);
  });
});

describe("classifyHost", () => {
  it("recognizes the app host, with or without a port in the config", () => {
    expect(classifyHost("app.platform.com", config)).toEqual({ kind: "app" });
    expect(classifyHost("app.localhost", { appHost: "app.localhost:3000", sitesRoot: "localhost" })).toEqual({
      kind: "app",
    });
  });

  it("recognizes free subdomains", () => {
    expect(classifyHost("demo.sites.com", config)).toEqual({ kind: "subdomain", host: "demo.sites.com", subdomain: "demo" });
    expect(classifyHost("demo.localhost", { appHost: "app.localhost:3000", sitesRoot: "localhost" })).toMatchObject({
      kind: "subdomain",
      subdomain: "demo",
    });
  });

  it("rejects the bare sites root, reserved, malformed and nested subdomains", () => {
    for (const host of ["sites.com", "www.sites.com", "api.sites.com", "-bad.sites.com", "ab.sites.com", "a.b.sites.com"]) {
      expect(classifyHost(host, config)).toEqual({ kind: "invalid" });
    }
  });

  it("treats other valid hostnames as custom domains", () => {
    expect(classifyHost("www.joesplumbing.com", config)).toEqual({ kind: "custom", host: "www.joesplumbing.com" });
  });

  it("rejects junk", () => {
    for (const host of [null, "localhost", "bad_host.com", "[::1]", "-x.com"]) {
      expect(classifyHost(host, config)).toEqual({ kind: "invalid" });
    }
  });
});

describe("marketing host", () => {
  const withMarketing = { appHost: "app.clickrockets.com", sitesRoot: "clickrockets.com", marketingHost: "clickrockets.com" };

  it("wins over the sites root when they are the same domain", () => {
    expect(classifyHost("clickrockets.com", withMarketing)).toEqual({ kind: "marketing" });
    expect(classifyHost("www.clickrockets.com", withMarketing)).toEqual({ kind: "marketing" });
    expect(classifyHost("acme.clickrockets.com", withMarketing)).toMatchObject({ kind: "subdomain", subdomain: "acme" });
    expect(classifyHost("app.clickrockets.com", withMarketing)).toEqual({ kind: "app" });
  });

  it("works locally on bare localhost", () => {
    const local = { appHost: "app.localhost:3000", sitesRoot: "localhost", marketingHost: "localhost:3000" };
    expect(classifyHost("localhost", local)).toEqual({ kind: "marketing" });
    expect(classifyHost("demo.localhost", local)).toMatchObject({ kind: "subdomain" });
  });

  it("is ignored when not configured", () => {
    expect(classifyHost("sites.com", config)).toEqual({ kind: "invalid" });
  });

  it("allows only the landing page and its icons", () => {
    for (const p of ["/", "/robots.txt", "/icon-1tixr7.png", "/apple-icon-1tixr7.png"]) expect(isMarketingPath(p)).toBe(true);
    for (const p of ["/login", "/dashboard", "/sites/x", "/icon/../x", "/api/public/forms"]) expect(isMarketingPath(p)).toBe(false);
  });
});

describe("routing helpers", () => {
  it("builds the internal rewrite path", () => {
    expect(siteRewritePath("demo.sites.com", "/")).toBe("/sites/demo.sites.com");
    expect(siteRewritePath("demo.sites.com", "/about/team")).toBe("/sites/demo.sites.com/about/team");
  });

  it("lets only the public form and report endpoints through on customer hosts", () => {
    expect(isCustomerPassthrough("/api/public/forms")).toBe(true);
    expect(isCustomerPassthrough("/api/public/report/x")).toBe(true);
    expect(isCustomerPassthrough("/api/public/formsx")).toBe(false);
    expect(isCustomerPassthrough("/api/stripe/webhook")).toBe(false);
    expect(isCustomerPassthrough("/dashboard")).toBe(false);
  });
});

describe("safeNextPath", async () => {
  const { safeNextPath } = await import("@/lib/app-url");
  it("keeps same-origin paths", () => {
    expect(safeNextPath("/dashboard/sites/x?tab=1#a")).toBe("/dashboard/sites/x?tab=1#a");
  });
  it("rejects anything that could leave the site", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "\\\\evil.com", "javascript:alert(1)", "", null, 42]) {
      expect(safeNextPath(bad)).toBe("/dashboard");
    }
  });
});
