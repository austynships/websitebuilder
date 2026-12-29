import type { BlockProps } from "./render-config";
import { PLACEHOLDER_PREFIX } from "./testimonials";

// What a block looks like when first dropped onto a page: realistic and finished,
// written for a generic local service business. Plain data, safe anywhere.

const NAV = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const PLACEHOLDER_REVIEW = (who: string) =>
  `${PLACEHOLDER_PREFIX} replace this with a real review from ${who}. Ask happy customers if you can quote them here.`;

export const BLOCK_DEFAULTS: BlockProps = {
  Header: {
    businessName: "Your Business",
    logo: "",
    links: NAV,
    phone: "(555) 010-0199",
    ctaLabel: "Get a free quote",
    ctaHref: "/contact",
  },
  Hero: {
    eyebrow: "Trusted local service",
    heading: "Reliable work, done right the first time",
    text: "Friendly, licensed professionals serving your area. Upfront pricing, on-time arrival and work we stand behind.",
    primaryLabel: "Get a free quote",
    primaryHref: "/contact",
    secondaryLabel: "Our services",
    secondaryHref: "/services",
    highlights: [{ text: "Licensed & insured" }, { text: "Same-week appointments" }, { text: "Satisfaction guaranteed" }],
    image: "",
    imageAlt: "",
  },
  Services: {
    heading: "What we do",
    intro: "From quick fixes to bigger projects, we handle it all with the same care.",
    items: [
      { icon: "wrench", title: "Repairs", description: "Fast, lasting fixes for everyday problems, often on the first visit." },
      { icon: "home", title: "Installations", description: "New fittings installed cleanly, safely and to code." },
      { icon: "shield", title: "Maintenance plans", description: "Regular check-ups that catch small issues before they get expensive." },
    ],
    ctaLabel: "",
    ctaHref: "/contact",
  },
  Gallery: {
    heading: "Recent work",
    intro: "A few of the projects we're proud of.",
    images: [
      { image: "", alt: "", caption: "" },
      { image: "", alt: "", caption: "" },
      { image: "", alt: "", caption: "" },
      { image: "", alt: "", caption: "" },
      { image: "", alt: "", caption: "" },
    ],
  },
  Testimonials: {
    heading: "What customers say",
    intro: "",
    items: [
      { quote: PLACEHOLDER_REVIEW("a customer"), name: "Customer name", detail: "Town or service" },
      { quote: PLACEHOLDER_REVIEW("another customer"), name: "Customer name", detail: "Town or service" },
      { quote: PLACEHOLDER_REVIEW("a repeat customer"), name: "Customer name", detail: "Town or service" },
    ],
  },
  ContactForm: {
    heading: "Get in touch",
    intro: "Tell us what you need and we'll get back to you within one business day.",
    askPhone: "yes",
    buttonLabel: "Send message",
    phone: "(555) 010-0199",
    email: "hello@example.com",
    address: "",
    hours: "Mon–Fri 8am–6pm\nSat 9am–1pm",
  },
  ServiceArea: {
    heading: "Areas we serve",
    intro: "We cover the whole region. Not sure if we come to you? Just ask.",
    areas: [{ name: "Downtown" }, { name: "Northside" }, { name: "Riverside" }, { name: "West End" }, { name: "Oak Park" }, { name: "Lakeview" }],
    location: null,
  },
  Footer: {
    businessName: "Your Business",
    tagline: "Friendly, reliable service for homes and businesses in your area.",
    phone: "(555) 010-0199",
    email: "hello@example.com",
    address: "",
    links: NAV,
    legal: "© Your Business. All rights reserved.",
  },
};
