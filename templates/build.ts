// Helpers for writing templates as typed data (PRD 8.4).

import { BLOCK_DEFAULTS, PLACEHOLDER_REVIEW } from "@/components/blocks/defaults";
import type { BlockName, BlockProps } from "@/components/blocks/render-config";
import type { Theme } from "@/lib/sites/theme";

export type Block = { [K in BlockName]: { type: K; props: BlockProps[K] & { id: string } } }[BlockName];

export type TemplatePage = {
  path: string;
  title: string;
  meta_description: string;
  draft_data: { root: { props: Record<string, never> }; content: Block[] };
};

export const CATEGORIES = ["Trades & home services", "Health & beauty", "Food & hospitality", "Professional services"] as const;
export type Category = (typeof CATEGORIES)[number];

export type SiteTemplate = {
  id: string;
  name: string;
  category: Category;
  /** One line for the template picker. */
  description: string;
  theme: Theme;
  pages: (ctx: { businessName: string }) => TemplatePage[];
};

export function block<K extends BlockName>(type: K, id: string, props: Partial<BlockProps[K]> = {}): Block {
  return { type, props: { ...BLOCK_DEFAULTS[type], ...props, id } } as Block;
}

export function page(path: string, title: string, meta: string, content: Block[]): TemplatePage {
  return { path, title, meta_description: meta, draft_data: { root: { props: {} }, content } };
}

export const review = PLACEHOLDER_REVIEW;

/** Sample reviews: hidden on the live site until the owner replaces them. */
export function sampleReviews(who: string[], detail: string): BlockProps["Testimonials"]["items"] {
  return who.map((w) => ({ quote: review(w), name: "Customer name", detail }));
}

type Chrome = {
  nav: { label: string; href: string }[];
  phone: string;
  email: string;
  ctaLabel: string;
  ctaHref: string;
  tagline: string;
  address?: string;
};

/** The header and footer every page of a template shares. */
export function chrome(businessName: string, c: Chrome) {
  const name = businessName.trim() || "Your Business";
  return {
    name,
    header: (p: string) =>
      block("Header", `header-${p}`, { businessName: name, links: c.nav, phone: c.phone, ctaLabel: c.ctaLabel, ctaHref: c.ctaHref }),
    footer: (p: string) =>
      block("Footer", `footer-${p}`, {
        businessName: name,
        tagline: c.tagline,
        phone: c.phone,
        email: c.email,
        address: c.address ?? "",
        links: c.nav,
        legal: `© ${name}. All rights reserved.`,
      }),
  };
}
