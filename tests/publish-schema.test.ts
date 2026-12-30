import { describe, expect, it } from "vitest";
import { checkForPublish, type PublishPage } from "@/lib/editor/publish-schema";
import { TEMPLATES } from "@/templates";

const SITE = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const IMG = "33333333-3333-4333-8333-333333333333.webp";

const templatePages = (): PublishPage[] =>
  TEMPLATES["local-service"].pages({ businessName: "Blue Wave" }).map((p, i) => ({ id: `p${i}`, path: p.path, title: p.title, data: p.draft_data }));

const withBlock = (type: string, props: Record<string, unknown>): PublishPage[] => [
  { id: "home", path: "/", title: "Home", data: { content: [{ type, props: { id: "b1", ...props } }] } },
];

describe("checkForPublish", () => {
  it("passes the template as it comes, and warns that sample reviews stay hidden", () => {
    const check = checkForPublish(SITE, templatePages());
    expect(check.errors).toEqual([]);
    expect(check.warnings[0]).toMatch(/sample reviews are hidden/);
  });

  it("rejects unsafe links with the page and block named", () => {
    const { errors } = checkForPublish(SITE, withBlock("Hero", { primaryHref: "javascript:alert(1)" }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^Home page \(\/\) › Hero: Main button link isn't a valid link/);
  });

  it("only accepts this site's own uploaded images", () => {
    expect(checkForPublish(SITE, withBlock("Hero", { image: `${SITE}/${IMG}` })).errors).toEqual([]);
    expect(checkForPublish(SITE, withBlock("Hero", { image: `${OTHER}/${IMG}` })).errors[0]).toMatch(/isn't one of this site's uploaded images/);
    expect(checkForPublish(SITE, withBlock("Hero", { image: "https://evil.example/x.png" })).errors).toHaveLength(1);
  });

  it("rejects over-long text, bad emails, too many items and unknown blocks", () => {
    expect(checkForPublish(SITE, withBlock("Hero", { heading: "x".repeat(500) })).errors[0]).toMatch(/Main heading is too long/);
    expect(checkForPublish(SITE, withBlock("Footer", { email: "not-an-email" })).errors[0]).toMatch(/valid email/);
    expect(checkForPublish(SITE, withBlock("Hero", { highlights: Array(9).fill({ text: "x" }) })).errors[0]).toMatch(/up to 4/);
    expect(checkForPublish(SITE, withBlock("Script", {})).errors[0]).toMatch(/unknown block/);
  });

  it("needs a home page", () => {
    expect(checkForPublish(SITE, [{ id: "a", path: "/about", title: "About", data: { content: [] } }]).errors).toContain("Your site needs a home page.");
  });
});
