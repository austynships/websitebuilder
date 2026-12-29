import { z } from "zod";
import { BLOCK_NAMES } from "@/components/blocks/names";

// Shapes the editor may save. Block props are checked strictly at publish
// (Milestone 4); a draft only has to be well-formed Puck data of a sane size.

export const MAX_DRAFT_BYTES = 512 * 1024;
export const MAX_PAGES = 30;

const block = z.object({
  type: z.enum(BLOCK_NAMES),
  props: z.record(z.string(), z.unknown()).refine((p) => typeof p.id === "string", "Each block needs an id."),
});

export const draftSchema = z.object({
  root: z.object({ props: z.record(z.string(), z.unknown()).optional() }).catchall(z.unknown()),
  content: z.array(block).max(60, "A page can have up to 60 blocks."),
  zones: z.record(z.string(), z.array(block)).optional(),
});
export type Draft = z.infer<typeof draftSchema>;

export const EMPTY_DRAFT: Draft = { root: { props: {} }, content: [] };

/** Stored draft data, or an empty page if it isn't valid. */
export function toDraft(value: unknown): Draft {
  const parsed = draftSchema.safeParse(value);
  return parsed.success ? parsed.data : EMPTY_DRAFT;
}

// Page paths: "/" or lowercase words joined by hyphens, e.g. /services or /about/team.
const RESERVED_FIRST_SEGMENTS = new Set(["api", "_next", "sitemap", "robots", "favicon"]);

export const pathSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(100, "Use 100 characters or fewer.")
  .regex(/^\/$|^(\/[a-z0-9]+(-[a-z0-9]+)*)+$/, "Use lowercase letters, numbers and hyphens, starting with /, like /our-team.")
  .refine((p) => !RESERVED_FIRST_SEGMENTS.has(p.split("/")[1] ?? ""), "That address is reserved. Choose another.");

export const pageTitleSchema = z.string().trim().min(1, "Enter a page name.").max(70, "Use 70 characters or fewer.");
export const metaSchema = z.string().trim().max(160, "Use 160 characters or fewer.");

export function slugify(text: string): string {
  return (
    "/" +
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/g, "")
  );
}
