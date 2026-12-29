// Site templates as typed data (PRD 8.4). Milestone 3 fills in the page
// content (Puck data); for now each page starts empty.

import type { Theme } from "@/lib/sites/theme";

export type TemplatePage = { path: string; title: string; meta_description: string; draft_data: { content: unknown[]; root: { props: Record<string, unknown> } } };

export type SiteTemplate = { id: string; name: string; description: string; theme: Theme; pages: TemplatePage[] };

const emptyPage = (path: string, title: string, meta_description: string): TemplatePage => ({
  path,
  title,
  meta_description,
  draft_data: { content: [], root: { props: {} } },
});

export const TEMPLATES: Record<string, SiteTemplate> = {
  "local-service": {
    id: "local-service",
    name: "Local Service Business",
    description: "Home, Services, About and Contact pages",
    theme: { primaryColor: "#1d4ed8", backgroundColor: "#f8fafc", fontPair: "Modern", radius: "small" },
    pages: [
      emptyPage("/", "Home", ""),
      emptyPage("/services", "Services", ""),
      emptyPage("/about", "About", ""),
      emptyPage("/contact", "Contact", ""),
    ],
  },
};

export const DEFAULT_TEMPLATE_ID = "local-service";
