import { z } from "zod";
import { PLACEHOLDER_PREFIX } from "@/components/blocks/testimonials";
import type { BlockName } from "@/components/blocks/names";
import { SAMPLE_AGENT_NAMES, SAMPLE_LISTING_ADDRESSES, SAMPLE_STATS } from "@/components/blocks/samples";
import { isImagePath } from "@/lib/images/url";
import { safeHref } from "@/lib/sites/links";

// Strict checks run before publishing (PRD 8.6). Drafts only need to be
// well-formed; what goes live must match each block's fields exactly.

const BLOCK_LABELS: Record<BlockName, string> = {
  Header: "Header",
  Hero: "Hero",
  Services: "Services",
  Gallery: "Gallery",
  Testimonials: "Testimonials",
  ContactForm: "Contact form",
  ServiceArea: "Map / Service area",
  Listings: "Property listings",
  Stats: "Stats band",
  AgentProfile: "Agent / team profile",
  Footer: "Footer",
};

const text = (label: string, max: number) =>
  z.string({ error: `${label} must be text.` }).max(max, `${label} is too long (${max} characters at most).`).default("");

const link = (label: string) =>
  z
    .string()
    .max(500, `${label} is too long.`)
    .default("")
    .refine((v) => v.trim() === "" || safeHref(v) !== undefined, `${label} isn't a valid link. Use a page like /contact, a web address, mailto: or tel:.`);

const email = (label: string) =>
  z
    .string()
    .max(254)
    .default("")
    .refine((v) => v.trim() === "" || z.email().safeParse(v.trim()).success, `${label} isn't a valid email address.`);

function image(siteId: string, label: string) {
  return z
    .string()
    .default("")
    .refine((v) => v === "" || (isImagePath(v) && v.startsWith(`${siteId}/`)), `${label} isn't one of this site's uploaded images. Upload it again.`);
}

const items = <T extends z.ZodType>(label: string, item: T, max: number) =>
  z.array(item, { error: `${label} must be a list.` }).max(max, `${label} can have up to ${max} entries.`).default([]);

const navLink = (where: string) => z.object({ label: text(`${where} link text`, 40), href: link(`${where} link`) });

function blockSchemas(siteId: string) {
  return {
    Header: z.object({
      businessName: text("Business name", 80),
      logo: image(siteId, "Logo"),
      links: items("Menu links", navLink("Menu"), 8),
      phone: text("Phone number", 40),
      ctaLabel: text("Button text", 40),
      ctaHref: link("Button link"),
    }),
    Hero: z.object({
      eyebrow: text("Small heading", 80),
      heading: text("Main heading", 160),
      text: text("Text", 600),
      primaryLabel: text("Main button text", 40),
      primaryHref: link("Main button link"),
      secondaryLabel: text("Second button text", 40),
      secondaryHref: link("Second button link"),
      highlights: items("Highlights", z.object({ text: text("Highlight", 60) }), 4),
      image: image(siteId, "Image"),
      imageAlt: text("Image description", 200),
      layout: z.enum(["split", "photo"]).default("split"),
    }),
    Services: z.object({
      heading: text("Heading", 120),
      intro: text("Intro", 600),
      items: items(
        "Services",
        z.object({ icon: z.string().max(20).default("check"), title: text("Service name", 80), description: text("Service description", 400) }),
        12,
      ),
      ctaLabel: text("Button text", 40),
      ctaHref: link("Button link"),
    }),
    Gallery: z.object({
      heading: text("Heading", 120),
      intro: text("Intro", 600),
      images: items("Photos", z.object({ image: image(siteId, "Photo"), alt: text("Photo description", 200), caption: text("Caption", 120) }), 12),
    }),
    Testimonials: z.object({
      heading: text("Heading", 120),
      intro: text("Intro", 600),
      items: items("Reviews", z.object({ quote: text("Review", 800), name: text("Customer name", 80), detail: text("Review detail", 120) }), 9),
    }),
    ContactForm: z.object({
      heading: text("Heading", 120),
      intro: text("Intro", 600),
      askPhone: z.enum(["yes", "no"]).default("yes"),
      buttonLabel: text("Button text", 40),
      phone: text("Phone number", 40),
      email: email("Email address"),
      address: text("Address", 300),
      hours: text("Opening hours", 300),
    }),
    ServiceArea: z.object({
      heading: text("Heading", 120),
      intro: text("Intro", 600),
      areas: items("Areas", z.object({ name: text("Area name", 80) }), 30),
      location: z
        .object({ label: text("Map location", 200), lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) })
        .nullable()
        .default(null),
    }),
    Listings: z.object({
      heading: text("Heading", 120),
      intro: text("Intro", 600),
      items: items(
        "Properties",
        z.object({
          image: image(siteId, "Property photo"),
          alt: text("Photo description", 200),
          status: text("Property label", 30),
          price: text("Price", 40),
          address: text("Address", 120).refine((v) => !SAMPLE_LISTING_ADDRESSES.has(v.trim()), "Replace the sample properties with your own before publishing."),
          beds: text("Bedrooms", 10),
          baths: text("Bathrooms", 10),
          size: text("Size", 30),
          href: link("Property details link"),
        }),
        12,
      ),
      ctaLabel: text("Button text", 40),
      ctaHref: link("Button link"),
    }),
    Stats: z.object({
      heading: text("Heading", 120),
      items: items("Numbers", z.object({ value: text("Number", 20), label: text("Number label", 60) }), 4).refine(
        (list) => !list.some((i) => SAMPLE_STATS.has(`${i.value.trim()}|${i.label.trim()}`)),
        "Replace the sample numbers with your own before publishing.",
      ),
    }),
    AgentProfile: z.object({
      image: image(siteId, "Photo"),
      imageAlt: text("Photo description", 200),
      eyebrow: text("Small heading", 80),
      name: text("Name", 80).refine((v) => !SAMPLE_AGENT_NAMES.has(v.trim()), "Replace the sample agent with your own name, photo and details before publishing."),
      role: text("Job title", 80),
      bio: text("About", 1500),
      credentials: items("Credentials", z.object({ text: text("Credential", 80) }), 6),
      phone: text("Phone number", 40),
      email: email("Email address"),
      ctaLabel: text("Button text", 40),
      ctaHref: link("Button link"),
    }),
    Footer: z.object({
      businessName: text("Business name", 80),
      tagline: text("Short description", 300),
      phone: text("Phone number", 40),
      email: email("Email address"),
      address: text("Address", 300),
      links: items("Footer links", navLink("Footer"), 12),
      legal: text("Small print", 200),
    }),
  } satisfies Record<BlockName, z.ZodType>;
}

export type PublishPage = { id: string; path: string; title: string; data: { content: { type: string; props: Record<string, unknown> }[] } };
export type PublishCheck = { errors: string[]; warnings: string[] };

/** Every problem that would stop this site from publishing, in plain words. */
export function checkForPublish(siteId: string, pages: PublishPage[]): PublishCheck {
  const schemas = blockSchemas(siteId) as Record<string, z.ZodType>;
  const errors: string[] = [];
  let placeholders = 0;

  if (!pages.some((p) => p.path === "/")) errors.push("Your site needs a home page.");

  for (const page of pages) {
    const where = `${page.title} page (${page.path})`;
    for (const block of page.data.content) {
      const schema = schemas[block.type];
      const label = BLOCK_LABELS[block.type as BlockName] ?? block.type;
      if (!schema) {
        errors.push(`${where}: unknown block "${block.type}". Delete it and add it again.`);
        continue;
      }
      const props = Object.fromEntries(Object.entries(block.props).filter(([key]) => key !== "id"));
      const result = schema.safeParse(props);
      if (!result.success) {
        for (const issue of result.error.issues.slice(0, 3)) errors.push(`${where} › ${label}: ${issue.message}`);
      }
      if (block.type === "Testimonials" && Array.isArray(props.items)) {
        placeholders += props.items.filter((t) => typeof t?.quote === "string" && t.quote.trim().startsWith(PLACEHOLDER_PREFIX)).length;
      }
    }
  }

  const warnings =
    placeholders > 0
      ? [`${placeholders} sample review${placeholders === 1 ? " is" : "s are"} hidden on your live site. Replace them with real reviews to show them.`]
      : [];
  return { errors: errors.slice(0, 20), warnings };
}
