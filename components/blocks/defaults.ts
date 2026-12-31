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
    layout: "split",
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
  Listings: {
    heading: "Featured listings",
    intro: "A selection of homes available now.",
    items: [
      { image: "", alt: "", status: "For sale", price: "$000,000", address: "Property address", beds: "3", baths: "2", size: "1,800 sq ft", href: "" },
      { image: "", alt: "", status: "For sale", price: "$000,000", address: "Property address", beds: "4", baths: "3", size: "2,400 sq ft", href: "" },
      { image: "", alt: "", status: "Sold", price: "$000,000", address: "Property address", beds: "2", baths: "1", size: "1,100 sq ft", href: "" },
    ],
    ctaLabel: "",
    ctaHref: "/contact",
  },
  Stats: {
    heading: "",
    items: [
      { value: "10+", label: "Years in business" },
      { value: "500+", label: "Happy customers" },
      { value: "5★", label: "Average rating" },
    ],
  },
  AgentProfile: {
    image: "",
    imageAlt: "",
    eyebrow: "Meet your agent",
    name: "Your name",
    role: "Your job title",
    bio: "Introduce yourself: how long you've been doing this, what you specialise in, and why clients choose you.",
    credentials: [{ text: "Licensed & insured" }, { text: "Local expert" }],
    phone: "(555) 010-0199",
    email: "hello@example.com",
    ctaLabel: "Get in touch",
    ctaHref: "/contact",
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
