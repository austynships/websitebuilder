import { describe, expect, it } from "vitest";
import { normalizeCustomDomain, platformRoot } from "@/lib/domains/validate";

const config = { appHost: "app.platform.com", sitesRoot: "sites.com" };
const ok = (input: string) => normalizeCustomDomain(input, config);

describe("normalizeCustomDomain", () => {
  it("normalizes user input", () => {
    expect(ok("  https://Example.COM/contact?x=1 ")).toEqual({ ok: true, hostname: "example.com" });
    expect(ok("www.example.com.")).toEqual({ ok: true, hostname: "www.example.com" });
    expect(ok("example.com:8080")).toEqual({ ok: true, hostname: "example.com" });
  });

  it("converts international names to punycode", () => {
    expect(ok("bücher.de")).toEqual({ ok: true, hostname: "xn--bcher-kva.de" });
  });

  it("rejects IP addresses", () => {
    for (const input of ["192.168.0.1", "http://10.0.0.1/", "[::1]", "::1"]) expect(ok(input).ok).toBe(false);
  });

  it("rejects platform-owned domains", () => {
    for (const input of ["sites.com", "demo.sites.com", "platform.com", "app.platform.com", "x.vercel.app", "a.localhost"]) {
      expect(ok(input).ok).toBe(false);
    }
  });

  it("rejects invalid names", () => {
    for (const input of ["", "example", "exa mple.com", "-example.com", "example.123", "me@example.com", "a..com"]) {
      expect(ok(input).ok).toBe(false);
    }
  });
});

describe("platformRoot", () => {
  it("drops the first label only when the app host has 3+ labels", () => {
    expect(platformRoot("app.platform.com")).toBe("platform.com");
    expect(platformRoot("app.localhost:3000")).toBe("app.localhost");
    expect(platformRoot("platform.com")).toBe("platform.com");
  });
});
