import { describe, expect, it } from "vitest";
import { MAX_DRAFT_BYTES, draftSchema, pathSchema, slugify, toDraft } from "@/lib/editor/schema";
import { TEMPLATES } from "@/templates";

describe("pathSchema", () => {
  it.each(["/", "/services", "/about-us", "/services/plumbing"])("accepts %s", (p) => expect(pathSchema.safeParse(p).success).toBe(true));
  it.each(["services", "/a b", "/api", "/api/x", "/_next", "/robots.txt", "/sitemap.xml", "//x", "/x/", "/a--b", "/-a", `/${"a".repeat(120)}`])(
    "rejects %s",
    (p) => expect(pathSchema.safeParse(p).success).toBe(false),
  );
});

it("lowercases addresses", () => expect(pathSchema.parse(" /Services ")).toBe("/services"));

describe("slugify", () => {
  it("turns a page name into an address", () => expect(slugify("Our Prices & Plans!")).toBe("/our-prices-plans"));
});

describe("draftSchema", () => {
  it("rejects unknown block types and blocks without ids", () => {
    expect(draftSchema.safeParse({ root: { props: {} }, content: [{ type: "Script", props: { id: "x" } }] }).success).toBe(false);
    expect(draftSchema.safeParse({ root: { props: {} }, content: [{ type: "Hero", props: {} }] }).success).toBe(false);
  });

  it("turns damaged stored data into an empty page", () => {
    expect(toDraft("nonsense").content).toEqual([]);
    expect(toDraft(null).content).toEqual([]);
  });
});

describe("Local Service Business template", () => {
  const pages = TEMPLATES["local-service"].pages({ businessName: "Blue Wave Plumbing" });

  it("has Home, Services, About and Contact", () => {
    expect(pages.map((p) => p.path)).toEqual(["/", "/services", "/about", "/contact"]);
  });

  it("produces valid drafts with unique block ids", () => {
    const ids = new Set<string>();
    for (const page of pages) {
      expect(draftSchema.safeParse(page.draft_data).success, page.path).toBe(true);
      expect(JSON.stringify(page.draft_data).length).toBeLessThan(MAX_DRAFT_BYTES);
      for (const b of page.draft_data.content) {
        expect(ids.has(b.props.id), b.props.id).toBe(false);
        ids.add(b.props.id);
      }
    }
  });

  it("uses the business name and marks sample reviews", () => {
    const json = JSON.stringify(pages);
    expect(json).toContain("Blue Wave Plumbing");
    expect(json).toContain("Placeholder:");
  });
});
