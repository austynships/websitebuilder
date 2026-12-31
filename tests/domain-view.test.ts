import { describe, expect, it } from "vitest";
import { nextCheckDelay, pendingRecords, toDomainView, type DomainView } from "@/lib/domains/view";

const view = (over: Partial<DomainView>): DomainView => ({
  hostname: "example.com",
  role: "primary",
  status: "pending_verification",
  records: [],
  lastError: null,
  lastCheckedAt: null,
  disableAfter: null,
  ...over,
});

describe("domain records shown to the customer", () => {
  it("lists records of unconnected domains once, verification first", () => {
    const a = { type: "A", name: "@", value: "1.2.3.4", purpose: "routing" as const };
    const txt = { type: "TXT", name: "_vercel", value: "vc-domain-verify=example.com,abc", purpose: "verification" as const };
    const cname = { type: "CNAME", name: "www", value: "cname.example.net", purpose: "routing" as const };
    const records = pendingRecords([
      view({ records: [a, txt] }),
      view({ hostname: "www.example.com", role: "redirect", records: [cname, txt] }),
    ]);
    expect(records).toEqual([txt, a, cname]);
  });

  it("leaves out domains that are already connected", () => {
    const a = { type: "A", name: "@", value: "1.2.3.4", purpose: "routing" as const };
    expect(pendingRecords([view({ status: "active", records: [a] })])).toEqual([]);
  });

  it("drops malformed stored records", () => {
    const v = toDomainView({ hostname: "x.com", role: "primary", status: "pending_dns", dns_records: [null, { type: "A" }, { type: "A", value: "1.1.1.1", name: "@" }], last_error: null });
    expect(v.records).toEqual([{ type: "A", name: "@", value: "1.1.1.1", purpose: "routing" }]);
  });
});

describe("automatic status checks", () => {
  it("start every 10 seconds and slow down over time", () => {
    expect(nextCheckDelay(0)).toBe(10);
    expect(nextCheckDelay(17)).toBe(10);
    expect(nextCheckDelay(18)).toBe(30);
    expect(nextCheckDelay(100)).toBe(120);
  });
});
