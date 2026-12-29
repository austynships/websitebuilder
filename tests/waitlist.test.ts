import { describe, expect, it } from "vitest";
import { HONEYPOT_FIELD, parseSignup } from "@/lib/waitlist/schema";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

describe("parseSignup", () => {
  it("normalizes a valid email", () => {
    expect(parseSignup(form({ email: "  Joe@Example.COM ", source: "landing-hero" }))).toEqual({
      kind: "ok",
      email: "joe@example.com",
      source: "landing-hero",
    });
  });

  it("rejects invalid and overlong emails", () => {
    for (const email of ["", "joe", "joe@", "@example.com", "joe@example", `${"a".repeat(250)}@x.com`]) {
      expect(parseSignup(form({ email })).kind).toBe("invalid");
    }
  });

  it("flags a filled honeypot as a bot", () => {
    expect(parseSignup(form({ email: "joe@example.com", [HONEYPOT_FIELD]: "http://spam" }))).toEqual({ kind: "bot" });
  });

  it("falls back to a safe source label", () => {
    const parsed = parseSignup(form({ email: "joe@example.com", source: "<script>" }));
    expect(parsed).toMatchObject({ kind: "ok", source: "landing" });
  });
});
