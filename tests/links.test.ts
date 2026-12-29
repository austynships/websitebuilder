import { describe, expect, it } from "vitest";
import { safeHref, telHref } from "@/lib/sites/links";

describe("safeHref", () => {
  it.each([
    ["https://example.com/a", "https://example.com/a"],
    ["http://example.com", "http://example.com"],
    ["mailto:hi@example.com", "mailto:hi@example.com"],
    ["tel:+15550100", "tel:+15550100"],
    ["/contact", "/contact"],
    ["#quote", "#quote"],
    ["example.com/pricing", "https://example.com/pricing"],
    ["//example.com", "https://example.com"],
  ])("allows %s", (input, out) => expect(safeHref(input)).toBe(out));

  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,hi", "vbscript:x", "ftp://x.com", "/\\evil.com", "java\nscript:alert(1)", "", "   ", null, 42])(
    "rejects %s",
    (input) => expect(safeHref(input)).toBeUndefined(),
  );
});

describe("telHref", () => {
  it("builds a tel: link from a formatted number", () => expect(telHref("(555) 010-0199")).toBe("tel:5550100199"));
  it("ignores text without enough digits", () => expect(telHref("call us")).toBeUndefined());
});
