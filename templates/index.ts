// Site templates as typed data (PRD 8.4). Adding a template means adding an
// entry here; no schema changes. Pages are built from the business name so a
// new site reads as the owner's from the first look.

import { BLOCK_DEFAULTS, PLACEHOLDER_REVIEW } from "@/components/blocks/defaults";
import type { BlockName, BlockProps } from "@/components/blocks/render-config";
import type { Theme } from "@/lib/sites/theme";

type Block = { [K in BlockName]: { type: K; props: BlockProps[K] & { id: string } } }[BlockName];
export type TemplatePage = {
  path: string;
  title: string;
  meta_description: string;
  draft_data: { root: { props: Record<string, never> }; content: Block[] };
};
export type SiteTemplate = {
  id: string;
  name: string;
  description: string;
  theme: Theme;
  pages: (ctx: { businessName: string }) => TemplatePage[];
};

function block<K extends BlockName>(type: K, id: string, props: Partial<BlockProps[K]> = {}): Block {
  return { type, props: { ...BLOCK_DEFAULTS[type], ...props, id } } as Block;
}

function page(path: string, title: string, meta: string, content: Block[]): TemplatePage {
  return { path, title, meta_description: meta, draft_data: { root: { props: {} }, content } };
}

function localService({ businessName }: { businessName: string }): TemplatePage[] {
  const name = businessName.trim() || "Your Business";
  const header = (p: string) => block("Header", `header-${p}`, { businessName: name });
  const footer = (p: string) =>
    block("Footer", `footer-${p}`, { businessName: name, legal: `© ${name}. All rights reserved.` });

  return [
    page("/", "Home", `${name}: friendly, reliable local service with upfront pricing. Get a free quote today.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Trusted local service",
        heading: `${name}: reliable work, done right the first time`,
      }),
      block("Services", "services-home", {
        heading: "How we can help",
        intro: "Whatever the job, you get the same careful, tidy work and clear communication.",
        ctaLabel: "See all services",
        ctaHref: "/services",
      }),
      block("Testimonials", "reviews-home"),
      block("ServiceArea", "area-home"),
      block("ContactForm", "contact-home", {
        heading: "Ready when you are",
        intro: "Tell us about the job and we'll send a free, no-obligation quote.",
      }),
      footer("home"),
    ]),

    page("/services", "Services", `Repairs, installations and maintenance from ${name}. See what we offer and request a quote.`, [
      header("services"),
      block("Hero", "hero-services", {
        eyebrow: "Our services",
        heading: "Everything you need, from one team you can trust",
        text: "Clear quotes before we start, tidy work while we're there, and a follow-up to make sure you're happy.",
        primaryLabel: "Request a quote",
        secondaryLabel: "",
        highlights: [],
      }),
      block("Services", "services-services", {
        heading: "What we offer",
        intro: "Not sure what you need? Describe the problem and we'll point you in the right direction.",
        items: [
          { icon: "wrench", title: "Repairs", description: "Fast, lasting fixes for leaks, breakdowns and everyday wear, often on the first visit." },
          { icon: "home", title: "Installations", description: "New fittings and upgrades installed cleanly, safely and to code." },
          { icon: "shield", title: "Maintenance plans", description: "Seasonal check-ups that catch small issues before they become expensive ones." },
          { icon: "bolt", title: "Emergency call-outs", description: "Something urgent? Call us and we'll get someone to you as quickly as we can." },
          { icon: "sparkle", title: "Upgrades", description: "Modern, efficient replacements that save money and hassle over time." },
          { icon: "clock", title: "Inspections", description: "A thorough look and an honest written report, ideal before buying or selling." },
        ],
        ctaLabel: "Get a free quote",
        ctaHref: "/contact",
      }),
      block("ContactForm", "contact-services", {
        heading: "Tell us about your project",
        intro: "We reply within one business day, usually much sooner.",
      }),
      footer("services"),
    ]),

    page("/about", "About", `Meet ${name}: a local team that takes pride in honest prices and careful work.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "About us",
        heading: "Local people who care about doing the job properly",
        text: `${name} started with a simple idea: show up on time, explain things clearly, and leave every home better than we found it. Replace this with your own story: how you started, what you believe in, and who's on the team.`,
        primaryLabel: "Work with us",
        secondaryLabel: "",
        highlights: [{ text: "Locally owned" }, { text: "Fully insured" }],
      }),
      block("Gallery", "gallery-about", {
        heading: "Our work",
        intro: "Add photos of finished jobs, your team and your vans. Real photos build trust.",
      }),
      block("Testimonials", "reviews-about", {
        heading: "Why customers come back",
        items: [
          { quote: PLACEHOLDER_REVIEW("a long-time customer"), name: "Customer name", detail: "Town or service" },
          { quote: PLACEHOLDER_REVIEW("a recent customer"), name: "Customer name", detail: "Town or service" },
          { quote: PLACEHOLDER_REVIEW("a business customer"), name: "Customer name", detail: "Town or service" },
        ],
      }),
      footer("about"),
    ]),

    page("/contact", "Contact", `Contact ${name} for a free quote. Call, email or send us a message.`, [
      header("contact"),
      block("ContactForm", "contact-contact", {
        heading: "Get your free quote",
        intro: "Send a message, give us a call, or drop us an email. We'll get back to you within one business day.",
      }),
      block("ServiceArea", "area-contact"),
      footer("contact"),
    ]),
  ];
}

export const TEMPLATES: Record<string, SiteTemplate> = {
  "local-service": {
    id: "local-service",
    name: "Local Service Business",
    description: "Home, Services, About and Contact pages",
    theme: { primaryColor: "#1d4ed8", backgroundColor: "#f8fafc", fontPair: "Modern", radius: "small" },
    pages: localService,
  },
};

export const DEFAULT_TEMPLATE_ID = "local-service";
