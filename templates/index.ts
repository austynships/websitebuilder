// The template library (PRD 8.4): templates stored as typed data. Adding a
// template means adding a file in ./library and listing it here; no schema
// changes. Pages are built from the business name so a new site reads as the
// owner's from the first look.

import { CATEGORIES, type SiteTemplate } from "./build";
import { accountantTemplate } from "./library/accountant";
import { cafeTemplate } from "./library/cafe";
import { clinicTemplate } from "./library/clinic";
import { hairSalonTemplate } from "./library/hair-salon";
import { landscapingTemplate } from "./library/landscaping";
import { localServiceTemplate } from "./library/local-service";
import { realEstateTemplate } from "./library/real-estate";
import { restaurantTemplate } from "./library/restaurant";

export type { Category, SiteTemplate, TemplatePage } from "./build";
export { CATEGORIES };

/** In the order the picker shows them. */
export const TEMPLATE_LIST: SiteTemplate[] = [
  localServiceTemplate,
  landscapingTemplate,
  hairSalonTemplate,
  clinicTemplate,
  restaurantTemplate,
  cafeTemplate,
  accountantTemplate,
  realEstateTemplate,
];

export const TEMPLATES: Record<string, SiteTemplate> = Object.fromEntries(TEMPLATE_LIST.map((t) => [t.id, t]));

export const DEFAULT_TEMPLATE_ID = "local-service";

/** What the template picker needs: no page builders, safe to send to the browser. */
export type TemplateSummary = Pick<SiteTemplate, "id" | "name" | "category" | "description" | "theme"> & { pages: string[] };

export function templateSummaries(): TemplateSummary[] {
  return TEMPLATE_LIST.map(({ id, name, category, description, theme, pages }) => ({
    id,
    name,
    category,
    description,
    theme,
    pages: pages({ businessName: name }).map((p) => p.title),
  }));
}
