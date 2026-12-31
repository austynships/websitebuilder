// "Real Estate Agent": estate agents, realtors and property managers.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Buy & sell", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0156",
    email: "hello@example.com",
    ctaLabel: "Free valuation",
    ctaHref: "/contact",
    tagline: "Local property experts helping you move with confidence.",
    address: "22 Station Road\nYour Town",
  });
  const services = [
    { icon: "key" as const, title: "Selling your home", description: "Honest pricing advice, great photography and marketing that reaches serious buyers." },
    { icon: "home" as const, title: "Buying a home", description: "Find the right place faster with local knowledge and early access to new listings." },
    { icon: "chart" as const, title: "Free valuations", description: "Know what your home is worth today, based on real local sales." },
    { icon: "briefcase" as const, title: "Lettings & management", description: "Tenant finding, rent collection and maintenance handled for landlords." },
    { icon: "shield" as const, title: "Negotiation", description: "We protect your price and keep your sale on track through to completion." },
    { icon: "calendar" as const, title: "Viewings", description: "Accompanied viewings, evenings and weekends included." },
  ];

  return [
    page("/", "Home", `${name}: local real estate experts for buying, selling and letting. Book a free valuation.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Local property experts",
        heading: "Sell for the right price. Buy with confidence.",
        text: `${name} knows these streets. We'll help you price it right, market it well and get you moving.`,
        primaryLabel: "Book a free valuation",
        secondaryLabel: "How we work",
        secondaryHref: "/services",
        highlights: [{ text: "Free, no-obligation valuations" }, { text: "Evening & weekend viewings" }, { text: "Local for 15+ years" }],
      }),
      block("Services", "services-home", { heading: "How we can help", intro: "Buying, selling or letting, we're with you at every step.", items: services.slice(0, 3), ctaLabel: "Learn more", ctaHref: "/services" }),
      block("Gallery", "gallery-home", { heading: "Recently sold", intro: "Show homes you've sold or let. Add the area and 'Sold' in the caption." }),
      block("Testimonials", "reviews-home", { heading: "Moves we've made happen", items: sampleReviews(["a seller", "a first-time buyer", "a landlord"], "Area") }),
      block("ServiceArea", "area-home", { heading: "Areas we cover" }),
      footer("home"),
    ]),
    page("/services", "Buy & sell", `Selling, buying, valuations and lettings with ${name}.`, [
      header("services"),
      block("Hero", "hero-services", {
        eyebrow: "Buy & sell",
        heading: "Expert help, whichever way you're moving",
        text: "Whether you're selling, buying or letting, you'll get honest advice, clear fees and a team that picks up the phone.",
        primaryLabel: "Book a valuation",
        secondaryLabel: "",
        highlights: [],
      }),
      block("Services", "services-services", { heading: "Our services", intro: "", items: services, ctaLabel: "Talk to us", ctaHref: "/contact" }),
      block("ContactForm", "contact-services", { heading: "Thinking of moving?", intro: "Tell us what you're planning and we'll be in touch to talk it through." }),
      footer("services"),
    ]),
    page("/about", "About", `Meet the team at ${name}.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "About us",
        heading: "Independent, local and on your side",
        text: `${name} has helped hundreds of local families move. As an independent agency, we put your goals first and know every street we cover.`,
        primaryLabel: "Get in touch",
        secondaryLabel: "",
        highlights: [{ text: "Independent agency" }, { text: "Licensed & regulated" }],
      }),
      block("Gallery", "gallery-about", { heading: "Meet the team", intro: "Add friendly photos of your team and your office." }),
      footer("about"),
    ]),
    page("/contact", "Contact", `Contact ${name} for a free valuation or to arrange a viewing.`, [
      header("contact"),
      block("ContactForm", "contact-contact", {
        heading: "Book a free valuation",
        intro: "Tell us the address and when suits you, or ask us anything about buying, selling or letting.",
        address: "22 Station Road\nYour Town",
        hours: "Mon–Fri 9am–6pm\nSat 9am–4pm",
      }),
      block("ServiceArea", "area-contact", { heading: "Areas we cover" }),
      footer("contact"),
    ]),
  ];
}

export const realEstateTemplate: SiteTemplate = {
  id: "real-estate",
  name: "Real Estate Agent",
  category: "Professional services",
  description: "For estate agents, realtors and property managers.",
  theme: { primaryColor: "#f59e0b", backgroundColor: "#0f172a", fontPair: "Bold", radius: "none" },
  pages,
};
