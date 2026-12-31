// "Restaurant": restaurants, bistros and pubs.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "Our story", href: "/about" },
  { label: "Visit", href: "/visit" },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0188",
    email: "bookings@example.com",
    ctaLabel: "Reserve a table",
    ctaHref: "/visit",
    tagline: "Seasonal cooking, good wine and a warm welcome.",
    address: "8 Market Square\nYour Town",
  });
  const menu = [
    { icon: "utensils" as const, title: "Starters", description: "Burrata with roasted tomatoes $12 · Soup of the day $9 · Crispy calamari $13" },
    { icon: "star" as const, title: "Mains", description: "Slow-cooked short rib $28 · Pan-roasted salmon $26 · Wild mushroom risotto (v) $22" },
    { icon: "leaf" as const, title: "From the garden", description: "Seasonal salads and sides, all available as a main. Ask about vegan options." },
    { icon: "heart" as const, title: "Desserts", description: "Dark chocolate tart $9 · Lemon posset $8 · Cheese plate $14" },
    { icon: "cup" as const, title: "Drinks", description: "Local beers, a short wine list chosen to go with the food, and alcohol-free cocktails." },
    { icon: "calendar" as const, title: "Private dining", description: "Room for up to 20 guests, with set menus for celebrations and work events." },
  ];

  return [
    page("/", "Home", `${name}: seasonal food, good wine and a warm welcome. Reserve your table today.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Now taking reservations",
        heading: "Honest food, made with care, served with a smile",
        text: `${name} cooks with what's in season, sourced from local farms and makers. Come hungry.`,
        primaryLabel: "Reserve a table",
        primaryHref: "/visit",
        secondaryLabel: "See the menu",
        secondaryHref: "/menu",
        highlights: [{ text: "Open for lunch & dinner" }, { text: "Vegetarian & vegan options" }, { text: "Private dining" }],
      }),
      block("Services", "services-home", { heading: "On the menu", intro: "A taste of what we're cooking this season.", items: menu.slice(0, 3), ctaLabel: "Full menu", ctaHref: "/menu" }),
      block("Gallery", "gallery-home", { heading: "From our kitchen", intro: "Add mouth-watering photos of your dishes, dining room and team." }),
      block("Testimonials", "reviews-home", { heading: "What our guests say", items: sampleReviews(["a regular guest", "a guest celebrating a birthday", "a food writer or local guide"], "Guest") }),
      block("ContactForm", "contact-home", { heading: "Book a table", intro: "Tell us the date, time and number of guests. We'll confirm your booking by email.", buttonLabel: "Request booking" }),
      footer("home"),
    ]),
    page("/menu", "Menu", `See the menu at ${name}: seasonal starters, mains, desserts and drinks.`, [
      header("menu"),
      block("Hero", "hero-menu", {
        eyebrow: "Menu",
        heading: "This season's menu",
        text: "Our menu changes with the seasons. Vegetarian, vegan and gluten-free options are always available.",
        primaryLabel: "Reserve a table",
        primaryHref: "/visit",
        secondaryLabel: "",
        secondaryHref: "/visit",
        highlights: [],
      }),
      block("Services", "services-menu", { heading: "Menu", intro: "Please tell us about any allergies when you book.", items: menu, ctaLabel: "Book now", ctaHref: "/visit" }),
      footer("menu"),
    ]),
    page("/about", "Our story", `The story behind ${name}.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "Our story",
        heading: "A neighbourhood place, run by people who love to cook",
        text: `${name} began with a simple idea: cook good food with the best local ingredients and make everyone feel at home. Our kitchen works closely with nearby farms and makers.`,
        primaryLabel: "Come and visit",
        primaryHref: "/visit",
        secondaryLabel: "",
        secondaryHref: "/visit",
        highlights: [{ text: "Locally sourced" }, { text: "Family run" }],
      }),
      block("Gallery", "gallery-about", { heading: "Behind the scenes", intro: "Add photos of your team, your suppliers and your dining room." }),
      footer("about"),
    ]),
    page("/visit", "Visit", `Opening hours, location and reservations at ${name}.`, [
      header("visit"),
      block("ContactForm", "contact-visit", {
        heading: "Reservations & enquiries",
        intro: "Book a table, ask about private dining, or just say hello. For same-day bookings, please call.",
        buttonLabel: "Send request",
        address: "8 Market Square\nYour Town",
        hours: "Tue–Thu 12–3pm, 5–10pm\nFri–Sat 12–3pm, 5–11pm\nSun 12–5pm\nMon closed",
      }),
      block("ServiceArea", "area-visit", { heading: "Find us", intro: "On Market Square, two minutes from the station. Street parking is free after 6pm.", areas: [] }),
      footer("visit"),
    ]),
  ];
}

export const restaurantTemplate: SiteTemplate = {
  id: "restaurant",
  name: "Restaurant",
  category: "Food & hospitality",
  description: "For restaurants, bistros and pubs, with a menu and bookings.",
  theme: { primaryColor: "#9f1239", backgroundColor: "#fffaf4", fontPair: "Classic", radius: "small" },
  pages,
};
