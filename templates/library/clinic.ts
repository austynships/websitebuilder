// "Dental & Health Clinic": dentists, physiotherapists, chiropractors and clinics.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Treatments", href: "/treatments" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0175",
    email: "reception@example.com",
    ctaLabel: "Book a visit",
    ctaHref: "/contact",
    tagline: "Gentle, modern care for the whole family.",
    address: "Suite 2, 40 Park Road\nYour Town",
  });
  const treatments = [
    { icon: "shield" as const, title: "Check-ups", description: "Thorough exams that catch problems early, with clear advice and no rush." },
    { icon: "sparkle" as const, title: "Cleaning & hygiene", description: "Professional cleaning that leaves you feeling fresh and confident." },
    { icon: "heart" as const, title: "Gentle treatments", description: "Fillings and repairs done carefully, with plenty of time to ask questions." },
    { icon: "star" as const, title: "Cosmetic care", description: "Whitening and smile improvements, planned around what you want." },
    { icon: "bolt" as const, title: "Urgent appointments", description: "In pain? Call us first thing and we'll do our best to see you the same day." },
    { icon: "calendar" as const, title: "Family plans", description: "Simple monthly plans that cover routine care for the whole family." },
  ];

  return [
    page("/", "Home", `${name}: modern, gentle care for the whole family. New patients welcome.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "New patients welcome",
        heading: "Calm, caring treatment you'll feel good about",
        text: `${name} combines modern equipment with an unhurried approach, so every visit is comfortable and clear.`,
        primaryLabel: "Book a visit",
        secondaryLabel: "Our treatments",
        secondaryHref: "/treatments",
        highlights: [{ text: "Nervous patients welcome" }, { text: "Evening appointments" }, { text: "Easy parking" }],
      }),
      block("Services", "services-home", { heading: "How we can help", intro: "Everything you need to stay healthy, under one roof.", items: treatments.slice(0, 3), ctaLabel: "All treatments", ctaHref: "/treatments" }),
      block("Testimonials", "reviews-home", { heading: "What patients say", items: sampleReviews(["a new patient", "a nervous patient", "a parent of a young patient"], "Patient since 2020") }),
      block("ContactForm", "contact-home", { heading: "Book your appointment", intro: "Send us a message with a few times that suit you and we'll confirm.", buttonLabel: "Request appointment" }),
      footer("home"),
    ]),
    page("/treatments", "Treatments", `Treatments and services available at ${name}.`, [
      header("treatments"),
      block("Hero", "hero-treatments", {
        eyebrow: "Treatments",
        heading: "Care that fits your needs",
        text: "From routine check-ups to cosmetic care, we explain every option clearly so you can decide what's right for you.",
        primaryLabel: "Book a visit",
        secondaryLabel: "",
        secondaryHref: "/contact",
        highlights: [],
      }),
      block("Services", "services-treatments", { heading: "Our treatments", intro: "Not sure what you need? Book a check-up and we'll talk you through your options.", items: treatments, ctaLabel: "Book a visit", ctaHref: "/contact" }),
      footer("treatments"),
    ]),
    page("/about", "About", `Meet the team at ${name}.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "About us",
        heading: "A friendly team that takes time to listen",
        text: `Our experienced, registered team has looked after local families for years. We keep up with the latest techniques and always take time to explain what we're doing and why.`,
        primaryLabel: "Meet us in person",
        secondaryLabel: "",
        secondaryHref: "/contact",
        highlights: [{ text: "Registered professionals" }, { text: "Ongoing training" }],
      }),
      block("Gallery", "gallery-about", { heading: "Our clinic", intro: "Add photos of your reception, treatment rooms and team to help new patients feel at home." }),
      footer("about"),
    ]),
    page("/contact", "Contact", `Contact ${name} to book an appointment. New patients welcome.`, [
      header("contact"),
      block("ContactForm", "contact-contact", {
        heading: "Get in touch",
        intro: "Call us, email, or send a message below. For urgent problems, please phone.",
        buttonLabel: "Send message",
        address: "Suite 2, 40 Park Road\nYour Town",
        hours: "Mon–Thu 8am–7pm\nFri 8am–4pm\nSat 9am–1pm",
      }),
      block("ServiceArea", "area-contact", { heading: "Finding us", intro: "We're on Park Road with free parking outside and step-free access.", areas: [] }),
      footer("contact"),
    ]),
  ];
}

export const clinicTemplate: SiteTemplate = {
  id: "clinic",
  name: "Dental & Health Clinic",
  category: "Health & beauty",
  description: "For dentists, physiotherapists, chiropractors and clinics.",
  theme: { primaryColor: "#0f766e", backgroundColor: "#f5fbfa", fontPair: "Modern", radius: "large" },
  pages,
};
