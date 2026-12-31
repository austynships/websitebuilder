// "Landscaping & Gardens": landscapers, gardeners, tree and lawn care.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Our work", href: "/work" },
  { label: "Contact", href: "/contact" },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0142",
    email: "hello@example.com",
    ctaLabel: "Free estimate",
    ctaHref: "/contact",
    tagline: "Garden design, planting and year-round care for homes and businesses.",
  });
  const services = [
    { icon: "leaf" as const, title: "Garden design", description: "A plan that suits how you use your outdoor space, your soil and your budget." },
    { icon: "home" as const, title: "Patios & paths", description: "Stone, brick and timber hard landscaping, laid level and built to last." },
    { icon: "sparkle" as const, title: "Planting", description: "Borders, hedges and trees chosen to look good in every season." },
    { icon: "calendar" as const, title: "Seasonal maintenance", description: "Mowing, pruning and tidy-ups on a schedule that keeps things looking cared for." },
    { icon: "shield" as const, title: "Tree care", description: "Safe pruning, shaping and removal by an insured, experienced team." },
    { icon: "clock" as const, title: "Clear-outs", description: "Overgrown garden? We'll clear it, haul the waste and leave a clean slate." },
  ];

  return [
    page("/", "Home", `${name}: garden design, landscaping and year-round maintenance. Get a free estimate.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Landscaping & garden care",
        heading: "Outdoor spaces you'll actually want to spend time in",
        text: `${name} designs, builds and looks after gardens of every size, with honest estimates and tidy crews.`,
        primaryLabel: "Get a free estimate",
        secondaryLabel: "See our work",
        secondaryHref: "/work",
        highlights: [{ text: "Free on-site estimates" }, { text: "Fully insured" }, { text: "Year-round care plans" }],
      }),
      block("Services", "services-home", { heading: "What we do", intro: "From a fresh lawn to a full redesign.", items: services.slice(0, 3), ctaLabel: "All services", ctaHref: "/services" }),
      block("Gallery", "gallery-home", { heading: "Before & after", intro: "Add photos of gardens you've transformed. Before-and-after pairs work brilliantly." }),
      block("Testimonials", "reviews-home", { heading: "Happy gardens, happy owners", items: sampleReviews(["a homeowner", "a regular maintenance client", "a business client"], "Town or project") }),
      block("ServiceArea", "area-home", { heading: "Where we work" }),
      footer("home"),
    ]),
    page("/services", "Services", `Landscaping, planting, patios and garden maintenance from ${name}.`, [
      header("services"),
      block("Hero", "hero-services", {
        eyebrow: "Services",
        heading: "Design, build and care, all from one team",
        text: "Tell us what you'd love your garden to be and we'll take it from there, from first sketch to regular upkeep.",
        primaryLabel: "Book a free estimate",
        secondaryLabel: "",
        highlights: [],
      }),
      block("Services", "services-services", { heading: "Our services", intro: "Every job starts with a free visit and a written estimate.", items: services, ctaLabel: "Get a free estimate", ctaHref: "/contact" }),
      block("ContactForm", "contact-services", { heading: "Tell us about your garden", intro: "A rough idea and a few photos are plenty to get started." }),
      footer("services"),
    ]),
    page("/work", "Our work", `See gardens, patios and planting projects completed by ${name}.`, [
      header("work"),
      block("Gallery", "gallery-work", { heading: "Recent projects", intro: "Show your best work here: finished gardens, patios, planting schemes and your crew on the job." }),
      block("Testimonials", "reviews-work", { heading: "What clients say", items: sampleReviews(["a garden design client", "a patio client", "a maintenance client"], "Town or project") }),
      block("ContactForm", "contact-work", { heading: "Like what you see?", intro: "Let's talk about your outdoor space." }),
      footer("work"),
    ]),
    page("/contact", "Contact", `Contact ${name} for a free landscaping estimate.`, [
      header("contact"),
      block("ContactForm", "contact-contact", {
        heading: "Get your free estimate",
        intro: "Tell us a little about your garden and what you'd like done. We'll arrange a visit at a time that suits you.",
        hours: "Mon–Fri 7am–5pm\nSat 8am–12pm",
      }),
      block("ServiceArea", "area-contact", { heading: "Where we work" }),
      footer("contact"),
    ]),
  ];
}

export const landscapingTemplate: SiteTemplate = {
  id: "landscaping",
  name: "Landscaping & Gardens",
  category: "Trades & home services",
  description: "For landscapers, gardeners and tree and lawn care.",
  theme: { primaryColor: "#15803d", backgroundColor: "#f6faf3", fontPair: "Friendly", radius: "large" },
  pages,
};
