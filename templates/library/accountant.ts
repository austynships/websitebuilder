// "Accountant & Advisor": accountants, bookkeepers, lawyers and consultants.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0110",
    email: "office@example.com",
    ctaLabel: "Book a consultation",
    ctaHref: "/contact",
    tagline: "Clear advice for individuals and small businesses.",
    address: "Floor 3, 100 Main Street\nYour Town",
  });
  const services = [
    { icon: "chart" as const, title: "Bookkeeping", description: "Accurate monthly books so you always know where your business stands." },
    { icon: "briefcase" as const, title: "Tax returns", description: "Personal and business returns prepared carefully and filed on time." },
    { icon: "shield" as const, title: "Payroll", description: "Pay your team correctly and stay compliant, without the admin headache." },
    { icon: "star" as const, title: "Business advice", description: "Cash-flow planning, budgets and growth advice from someone who knows your numbers." },
    { icon: "calendar" as const, title: "Year-end accounts", description: "Year-end accounts and filings handled well before the deadline." },
    { icon: "home" as const, title: "Starting a business", description: "Setting up the right structure, registrations and systems from day one." },
  ];

  return [
    page("/", "Home", `${name}: accounting, tax and advice for individuals and small businesses. Book a free consultation.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Accounting & advice",
        heading: "Numbers made clear, so you can focus on what you do best",
        text: `${name} looks after the books, taxes and planning for small businesses and individuals, with fixed fees and plain English.`,
        primaryLabel: "Book a free consultation",
        secondaryLabel: "Our services",
        secondaryHref: "/services",
        highlights: [{ text: "Fixed monthly fees" }, { text: "Qualified & regulated" }, { text: "Cloud accounting experts" }],
      }),
      block("Services", "services-home", { heading: "How we help", intro: "Pick what you need, or let us take care of everything.", items: services.slice(0, 3), ctaLabel: "All services", ctaHref: "/services" }),
      block("Testimonials", "reviews-home", { heading: "Trusted by local businesses", items: sampleReviews(["a small business client", "a freelancer client", "a long-standing client"], "Business name") }),
      block("ContactForm", "contact-home", { heading: "Let's talk", intro: "Tell us a little about your situation. The first consultation is free and there's no obligation." }),
      footer("home"),
    ]),
    page("/services", "Services", `Bookkeeping, tax, payroll and business advice from ${name}.`, [
      header("services"),
      block("Hero", "hero-services", {
        eyebrow: "Services",
        heading: "Everything your finances need, under one roof",
        text: "Choose the help you need, from monthly bookkeeping to year-end accounts and tax, all at a fixed fee agreed up front.",
        primaryLabel: "Book a consultation",
        secondaryLabel: "",
        highlights: [],
      }),
      block("Services", "services-services", { heading: "Our services", intro: "Every engagement starts with a clear, written quote.", items: services, ctaLabel: "Get a quote", ctaHref: "/contact" }),
      footer("services"),
    ]),
    page("/about", "About", `About ${name}: experienced, qualified and easy to talk to.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "About us",
        heading: "Experienced advisors who explain things properly",
        text: `${name} is a qualified, independent practice. You get the expertise of a big firm with the personal attention of a local advisor who knows you by name.`,
        primaryLabel: "Meet us",
        secondaryLabel: "",
        highlights: [{ text: "Professionally qualified" }, { text: "Fully insured" }],
      }),
      block("Testimonials", "reviews-about", { heading: "Client stories", items: sampleReviews(["a client you helped through a tricky tax year", "a startup founder"], "Business name") }),
      footer("about"),
    ]),
    page("/contact", "Contact", `Contact ${name} to book a free consultation.`, [
      header("contact"),
      block("ContactForm", "contact-contact", {
        heading: "Book a free consultation",
        intro: "Send us a message and we'll reply within one working day to arrange a call or meeting.",
        address: "Floor 3, 100 Main Street\nYour Town",
        hours: "Mon–Fri 9am–5:30pm",
      }),
      block("ServiceArea", "area-contact", { heading: "Who we work with", intro: "We meet clients in person locally and work online with clients anywhere.", areas: [{ name: "In person locally" }, { name: "Online, anywhere" }] }),
      footer("contact"),
    ]),
  ];
}

export const accountantTemplate: SiteTemplate = {
  id: "accountant",
  name: "Accountant & Advisor",
  category: "Professional services",
  description: "For accountants, bookkeepers, lawyers and consultants.",
  theme: { primaryColor: "#1e3a8a", backgroundColor: "#ffffff", fontPair: "Classic", radius: "none" },
  pages,
};
