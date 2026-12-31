// "Hair & Beauty Salon": hair salons, barbers, nail and beauty studios.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Services & prices", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Book", href: "/book" },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0163",
    email: "hello@example.com",
    ctaLabel: "Book now",
    ctaHref: "/book",
    tagline: "Cuts, colour and care in a relaxed, friendly salon.",
    address: "12 High Street\nYour Town",
  });
  const services = [
    { icon: "scissors" as const, title: "Cut & finish", description: "Women's from $45 · Men's from $30 · Kids from $20. Includes wash and style." },
    { icon: "sparkle" as const, title: "Colour", description: "Full colour from $80 · Roots from $60 · Balayage and highlights from $120." },
    { icon: "heart" as const, title: "Treatments", description: "Deep conditioning and gloss treatments from $25 to bring back shine." },
    { icon: "star" as const, title: "Occasion styling", description: "Weddings, proms and special events. Trials available on request." },
    { icon: "leaf" as const, title: "Brows & lashes", description: "Shaping, tinting and lifts from $15." },
    { icon: "calendar" as const, title: "Consultations", description: "Free 15-minute chats before any big change. No pressure, just ideas." },
  ];

  return [
    page("/", "Home", `${name}: hair cuts, colour and styling in a relaxed, friendly salon. Book online today.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Hair & beauty",
        heading: "Leave feeling like the best version of you",
        text: `At ${name}, every appointment starts with a proper conversation about what you want, then expert hands to make it happen.`,
        primaryLabel: "Book an appointment",
        primaryHref: "/book",
        secondaryLabel: "See prices",
        secondaryHref: "/services",
        highlights: [{ text: "Experienced stylists" }, { text: "Free consultations" }, { text: "Evening appointments" }],
      }),
      block("Services", "services-home", { heading: "Our most-booked services", intro: "Prices are a guide. We'll confirm yours at your consultation.", items: services.slice(0, 3), ctaLabel: "Full price list", ctaHref: "/services" }),
      block("Gallery", "gallery-home", { heading: "Fresh from the chair", intro: "Add photos of your favourite cuts and colours. Clients love seeing real results." }),
      block("Testimonials", "reviews-home", { heading: "Kind words from clients", items: sampleReviews(["a regular client", "a colour client", "a bride you styled"], "Service") }),
      block("ContactForm", "contact-home", { heading: "Book your visit", intro: "Tell us what you'd like and when suits you. We'll confirm your appointment.", buttonLabel: "Request appointment" }),
      footer("home"),
    ]),
    page("/services", "Services & prices", `Hair cuts, colour, treatments and styling prices at ${name}.`, [
      header("services"),
      block("Hero", "hero-services", {
        eyebrow: "Services & prices",
        heading: "Something for every hair day",
        text: "From a quick trim to a complete change, our stylists will make sure you leave happy.",
        primaryLabel: "Book now",
        primaryHref: "/book",
        secondaryLabel: "",
        secondaryHref: "/book",
        highlights: [],
      }),
      block("Services", "services-services", { heading: "Price list", intro: "", items: services, ctaLabel: "Book an appointment", ctaHref: "/book" }),
      footer("services"),
    ]),
    page("/about", "About", `Meet the team at ${name}.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "About us",
        heading: "A salon that feels like your place",
        text: `${name} is a friendly, independent salon where you can relax, chat and leave looking your best. We use quality, cruelty-free products and keep up with the latest techniques.`,
        primaryLabel: "Book with us",
        primaryHref: "/book",
        secondaryLabel: "",
        secondaryHref: "/book",
        highlights: [{ text: "Independent & local" }, { text: "Cruelty-free products" }],
      }),
      block("Gallery", "gallery-about", { heading: "Inside the salon", intro: "Add photos of your space and your team." }),
      block("Testimonials", "reviews-about", { heading: "Why clients stay", items: sampleReviews(["a long-time client", "a new client"], "Service") }),
      footer("about"),
    ]),
    page("/book", "Book", `Book an appointment at ${name}. Call, email or send a request online.`, [
      header("book"),
      block("ContactForm", "contact-book", {
        heading: "Request an appointment",
        intro: "Tell us the service, your preferred days and times, and anything we should know. We'll confirm by phone or email.",
        buttonLabel: "Request appointment",
        address: "12 High Street\nYour Town",
        hours: "Tue–Fri 9am–8pm\nSat 9am–5pm\nSun–Mon closed",
      }),
      block("ServiceArea", "area-book", { heading: "Finding us", intro: "We're on the High Street, a short walk from the bus stop, with parking nearby.", areas: [] }),
      footer("book"),
    ]),
  ];
}

export const hairSalonTemplate: SiteTemplate = {
  id: "hair-salon",
  name: "Hair & Beauty Salon",
  category: "Health & beauty",
  description: "For hair salons, barbers, and nail and beauty studios.",
  theme: { primaryColor: "#be185d", backgroundColor: "#fff7f9", fontPair: "Elegant", radius: "large" },
  pages,
};
