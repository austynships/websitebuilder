import { describe, expect, it } from "vitest";
import { AA_NORMAL, contrastRatio } from "@/lib/dashboard/contrast";
import { MAX_DRAFT_BYTES, draftSchema, metaSchema, pageTitleSchema, pathSchema } from "@/lib/editor/schema";
import { checkForPublish } from "@/lib/editor/publish-schema";
import { themeInputSchema, themeVars } from "@/lib/sites/theme";
import { CATEGORIES, DEFAULT_TEMPLATE_ID, TEMPLATES, TEMPLATE_LIST, templateSummaries } from "@/templates";

// Every template in the library must be ready to publish as it comes.

const SITE = "11111111-1111-4111-8111-111111111111";

/** Internal links ("/menu", "/visit#contact") in any block prop. */
function internalLinks(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string" && /^\/(?!\/)/.test(value)) out.push(value.split("#")[0] || "/");
  else if (Array.isArray(value)) value.forEach((v) => internalLinks(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => internalLinks(v, out));
  return out;
}

describe("template library", () => {
  it("has unique ids, a default, and covers every category", () => {
    expect(new Set(TEMPLATE_LIST.map((t) => t.id)).size).toBe(TEMPLATE_LIST.length);
    expect(TEMPLATES[DEFAULT_TEMPLATE_ID]).toBeDefined();
    for (const c of CATEGORIES) expect(TEMPLATE_LIST.some((t) => t.category === c), c).toBe(true);
    expect(templateSummaries().every((s) => s.pages.length >= 3 && !("pages" in s && typeof s.pages === "function"))).toBe(true);
  });

  for (const template of TEMPLATE_LIST) {
    describe(template.name, () => {
      const pages = template.pages({ businessName: "Sunrise & Co" });

      it("has a valid theme with readable text and buttons", () => {
        expect(themeInputSchema.safeParse(template.theme).success).toBe(true);
        const vars = themeVars(template.theme);
        expect(contrastRatio(vars["--site-on-primary"], template.theme.primaryColor)!).toBeGreaterThanOrEqual(AA_NORMAL);
        expect(contrastRatio(vars["--site-text"] ?? vars["--site-fg"] ?? "#0f172a", template.theme.backgroundColor)!).toBeGreaterThanOrEqual(AA_NORMAL);
      });

      it("has a home page and valid, unique page addresses, titles and descriptions", () => {
        expect(pages[0].path).toBe("/");
        expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length);
        for (const p of pages) {
          expect(pathSchema.safeParse(p.path).success, p.path).toBe(true);
          expect(pageTitleSchema.safeParse(p.title).success, p.title).toBe(true);
          expect(metaSchema.safeParse(p.meta_description).success, `${p.path} description`).toBe(true);
          expect(p.meta_description).toContain("Sunrise & Co");
        }
      });

      it("produces valid drafts with unique block ids", () => {
        const ids = new Set<string>();
        for (const p of pages) {
          expect(draftSchema.safeParse(p.draft_data).success, p.path).toBe(true);
          expect(JSON.stringify(p.draft_data).length).toBeLessThan(MAX_DRAFT_BYTES);
          for (const b of p.draft_data.content) {
            expect(ids.has(b.props.id), b.props.id).toBe(false);
            ids.add(b.props.id);
          }
        }
      });

      it("passes the publish checks, with only the sample-review warning", () => {
        const check = checkForPublish(SITE, pages.map((p, i) => ({ id: `p${i}`, path: p.path, title: p.title, data: p.draft_data })));
        expect(check.errors).toEqual([]);
        for (const w of check.warnings) expect(w).toMatch(/sample reviews are hidden/);
      });

      it("only links to its own pages", () => {
        const paths = new Set(pages.map((p) => p.path));
        for (const p of pages) for (const link of internalLinks(p.draft_data)) expect(paths.has(link), `${p.path} links to ${link}`).toBe(true);
      });

      it("puts the business name in every header and footer", () => {
        for (const p of pages) {
          const named = p.draft_data.content.filter((b) => b.type === "Header" || b.type === "Footer");
          expect(named.length, p.path).toBe(2);
          for (const b of named) expect((b.props as { businessName: string }).businessName).toBe("Sunrise & Co");
        }
      });
    });
  }
});
