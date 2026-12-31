// "Café & Bakery": cafés, coffee shops, bakeries and food trucks.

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
    phone: "(555) 010-0121",
    email: "hello@example.com",
    ctaLabel: "Order ahead",
    ctaHref: "/visit",
    tagline: "Fresh bakes, great coffee and a seat by the window.",
    address: "3 Corner Lane\nYour Town",
  });
  const menu = [
    { icon: "cup" as const, title: "Coffee & tea", description: "Espresso, flat whites and pour-overs from local roasters. Oat and almond milk at no extra cost." },
    { icon: "sparkle" as const, title: "Fresh from the oven", description: "Croissants, sourdough, cinnamon buns and cookies, baked every morning." },
    { icon: "utensils" as const, title: "Breakfast & lunch", description: "Toasties, seasonal salads and soups, served until 3pm." },
    { icon: "heart" as const, title: "Cakes to order", description: "Birthday and celebration cakes made to order. Give us a few days' notice." },
    { icon: "leaf" as const, title: "Vegan & gluten-free", description: "A daily selection for every diet. Ask us what's on today." },
    { icon: "calendar" as const, title: "Catering", description: "Pastry platters and coffee for meetings and events." },
  ];

  return [
    page("/", "Home", `${name}: fresh bakes, great coffee and lunch made daily. Come and say hello.`, [
      header("home"),
      block("Hero", "hero-home", {
        eyebrow: "Baked fresh every morning",
        heading: "Good coffee, warm bakes, and a place to slow down",
        text: `${name} is your neighbourhood spot for a morning pick-me-up, a lazy lunch or a treat to take home.`,
        primaryLabel: "See the menu",
        primaryHref: "/menu",
        secondaryLabel: "Opening hours",
        secondaryHref: "/visit",
        highlights: [{ text: "Locally roasted coffee" }, { text: "Vegan options daily" }, { text: "Free Wi-Fi" }],
      }),
      block("Services", "services-home", { heading: "Today's favourites", intro: "", items: menu.slice(0, 3), ctaLabel: "Full menu", ctaHref: "/menu" }),
      block("Gallery", "gallery-home", { heading: "Fresh out of the oven", intro: "Add photos of your bakes, drinks and cosy corners." }),
      block("Testimonials", "reviews-home", { heading: "Regulars say it best", items: sampleReviews(["a morning regular", "a remote worker who loves your Wi-Fi", "someone who ordered a birthday cake"], "Regular") }),
      footer("home"),
    ]),
    page("/menu", "Menu", `The menu at ${name}: coffee, fresh bakes, breakfast and lunch.`, [
      header("menu"),
      block("Hero", "hero-menu", {
        eyebrow: "Menu",
        heading: "Made here, every day",
        text: "Everything is made fresh on site. Ask at the counter about today's specials and allergy information.",
        primaryLabel: "Order a cake",
        primaryHref: "/visit",
        secondaryLabel: "",
        secondaryHref: "/visit",
        highlights: [],
      }),
      block("Services", "services-menu", { heading: "What we serve", intro: "", items: menu, ctaLabel: "Order ahead", ctaHref: "/visit" }),
      footer("menu"),
    ]),
    page("/about", "Our story", `The story behind ${name}.`, [
      header("about"),
      block("Hero", "hero-about", {
        eyebrow: "Our story",
        heading: "Started with a love of baking and a very old oven",
        text: `${name} started with a love of baking and a very old oven. Today we bake every morning, pour coffee from local roasters, and save you the best seat by the window.`,
        primaryLabel: "Come and visit",
        primaryHref: "/visit",
        secondaryLabel: "",
        secondaryHref: "/visit",
        highlights: [{ text: "Independent" }, { text: "Zero-waste mindset" }],
      }),
      block("Gallery", "gallery-about", { heading: "Life at the café", intro: "Add photos of your team, your space and early-morning baking." }),
      footer("about"),
    ]),
    page("/visit", "Visit", `Opening hours, location, cake orders and catering at ${name}.`, [
      header("visit"),
      block("ContactForm", "contact-visit", {
        heading: "Orders & enquiries",
        intro: "Ordering a cake or catering? Tell us what you need and when. We'll confirm the details and price.",
        buttonLabel: "Send order request",
        address: "3 Corner Lane\nYour Town",
        hours: "Mon–Fri 7am–4pm\nSat–Sun 8am–3pm",
      }),
      block("ServiceArea", "area-visit", { heading: "Find us", intro: "On the corner of Corner Lane, with bike racks outside and seating indoors and out.", areas: [] }),
      footer("visit"),
    ]),
  ];
}

export const cafeTemplate: SiteTemplate = {
  id: "cafe",
  name: "Café & Bakery",
  category: "Food & hospitality",
  description: "For cafés, coffee shops, bakeries and food trucks.",
  theme: { primaryColor: "#9a3412", backgroundColor: "#fdf8f1", fontPair: "Friendly", radius: "large" },
  pages,
};
