import { describe, expect, it } from "vitest";
import { CONTACT_FORM_ID, CONTACT_HONEYPOT, parseSubmission, resultAnchor, returnPath } from "@/lib/forms/schema";

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

const valid = { name: "Sam Lee", email: "sam@example.com", message: "Do you fix boilers?", [CONTACT_FORM_ID]: "ContactForm-abc123" };

describe("contact form parsing", () => {
  it("accepts a normal submission and trims it", () => {
    const r = parseSubmission(form({ ...valid, name: "  Sam Lee ", phone: "" }));
    expect(r).toEqual({ ok: true, spam: false, formId: "ContactForm-abc123", data: { name: "Sam Lee", email: "sam@example.com", message: "Do you fix boilers?" } });
  });

  it("keeps an optional phone number", () => {
    const r = parseSubmission(form({ ...valid, phone: "555 0100" }));
    expect(r.ok && r.data.phone).toBe("555 0100");
  });

  it("marks honeypot submissions as spam", () => {
    const r = parseSubmission(form({ ...valid, [CONTACT_HONEYPOT]: "http://spam.example" }));
    expect(r.ok && r.spam).toBe(true);
  });

  it("rejects missing, invalid and too-long fields", () => {
    expect(parseSubmission(form({ ...valid, name: "   " })).ok).toBe(false);
    expect(parseSubmission(form({ ...valid, email: "not-an-email" })).ok).toBe(false);
    expect(parseSubmission(form({ ...valid, message: "x".repeat(5001) })).ok).toBe(false);
    expect(parseSubmission(form({ ...valid, phone: "1".repeat(41) })).ok).toBe(false);
    const noMessage = form(valid);
    noMessage.delete("message");
    expect(parseSubmission(noMessage).ok).toBe(false);
  });

  it("removes characters Postgres can't store", () => {
    const r = parseSubmission(form({ ...valid, message: "Hi\u0000 there\u0007\nthanks" }));
    expect(r.ok && r.data.message).toBe("Hi there\nthanks");
  });

  it("ignores a malformed form id", () => {
    const r = parseSubmission(form({ ...valid, [CONTACT_FORM_ID]: "x\"><script>" }));
    expect(r.formId).toBeNull();
    expect(resultAnchor(r.formId, "sent")).toBe("contact");
    expect(resultAnchor("ContactForm-1", "error")).toBe("cf-ContactForm-1-error");
  });
});

describe("return path", () => {
  it("sends visitors back to the page they were on, on the same host only", () => {
    expect(returnPath("https://demo.sites.com/contact?x=1", "demo.sites.com")).toBe("/contact");
    expect(returnPath("https://evil.example/contact", "demo.sites.com")).toBe("/");
    expect(returnPath(null, "demo.sites.com")).toBe("/");
    expect(returnPath("not a url", "demo.sites.com")).toBe("/");
    expect(returnPath(`https://demo.sites.com/${"a".repeat(300)}`, "demo.sites.com")).toBe("/");
  });
});
