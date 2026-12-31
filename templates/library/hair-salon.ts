// "Hair & Beauty Salon": hair salons, barbers, nail and beauty studios.
//
// Photos (public/template-assets/hair-salon) are from Unsplash, under the
// Unsplash License (free for commercial use, no attribution required). Source
// files, as images.unsplash.com/photo-{id}:
//   hero            1675034743339-0b0747047727
//   stylist         1580489944761-15a19d654956
//   look-balayage   1785456283212-338f5bc44d50    look-silver  1605980766335-d3a41c7332a1
//   look-waves      1522337360788-8b13dee7a37e    look-bob     1779350676620-fde279b1d023
//   look-curls      1560869713-7d0a29430803       look-pink    1470259078422-826894b933aa
//   salon-mirrors   1600948836101-f9ffda59d250    salon-chairs 1521590832167-7bcbfaa6381f
//   wash            1634449571010-02389ed0f9b0    colour       1707979577466-2d6109c68a45
//   blowdry         1580618672591-eb180b1a973f
//
// The stylist and the numbers are samples (components/blocks/samples.ts):
// publishing asks the owner to replace them first.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const photo = (file: string) => `template:hair-salon/${file}.webp`;

const NAV = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Book", href: "/book" },
];

const SERVICES = [
  { icon: "scissors" as const, title: "Cut & finish", description: "Women's from $55 · Men's from $35 · Kids from $25. Consultation, wash, cut and blow-dry." },
  { icon: "sparkle" as const, title: "Colour", description: "Root touch-up from $70 · Full colour from $95 · Toner and gloss from $45." },
  { icon: "star" as const, title: "Balayage & highlights", description: "Hand-painted balayage from $160 · Foil highlights from $130. Soft, natural, low-maintenance." },
  { icon: "heart" as const, title: "Treatments", description: "Bond-repair, deep conditioning and scalp treatments from $30, to bring back strength and shine." },
  { icon: "calendar" as const, title: "Bridal & occasion", description: "Wedding hair, updos and party styling from $85. Trials and on-location visits available." },
  { icon: "leaf" as const, title: "Brows & lashes", description: "Brow shape and tint from $25 · Lash lift and tint from $60." },
];

const LOOKS = [
  { image: photo("look-balayage"), alt: "Two women with long blonde and honey balayage waves", caption: "Honey balayage" },
  { image: photo("look-silver"), alt: "Long wavy hair blending from dark roots to silver ends", caption: "Silver melt" },
  { image: photo("look-waves"), alt: "Woman with long caramel waves against a pink wall", caption: "Caramel waves" },
  { image: photo("look-bob"), alt: "Sleek glossy chestnut bob from behind", caption: "Glossy bob" },
  { image: photo("look-curls"), alt: "Stylist shaping soft curls with a curling iron", caption: "Soft curls" },
  { image: photo("look-pink"), alt: "Woman tossing bright pink hair", caption: "Bold colour" },
];

const STATS = [
  { value: "12 years", label: "Behind the chair" },
  { value: "9,000+", label: "Happy clients" },
  { value: "5★", label: "Google rating" },
  { value: "100%", label: "Cruelty-free products" },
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

  const stylist = (id: string, short: boolean) =>
    block("AgentProfile", id, {
      image: photo("stylist"),
      imageAlt: "Jamie Rivera smiling in the salon",
      eyebrow: "Meet your stylist",
      name: "Jamie Rivera",
      role: `Owner & senior colourist, ${name}`,
      bio: short
        ? "Every appointment starts with a proper chat about your hair, your routine and the look you love. Then I'll give you honest advice and a style that still looks great on day five."
        : "Every appointment starts with a proper chat about your hair, your routine and the look you love. Then I'll give you honest advice and a style that still looks great on day five.\n\nI opened the salon to create the kind of place I'd want to visit myself: calm, friendly and never rushed. Our team keeps training every year, so you get the latest techniques with none of the attitude.",
      credentials: [{ text: "Advanced colour specialist" }, { text: "Balayage & lived-in colour" }, { text: "Bridal hair certified" }, { text: "Olaplex trained" }],
      phone: "(555) 010-0163",
      email: "hello@example.com",
      ctaLabel: short ? "Book with Jamie" : "Book an appointment",
      ctaHref: "/book",
    });

  const reviews = (id: string) =>
    block("Testimonials", id, { heading: "Kind words from clients", intro: "", items: sampleReviews(["a regular client", "a balayage client", "a bride you styled"], "Service") });

  const booking = (id: string, heading = "Book your visit") =>
    block("ContactForm", id, {
      heading,
      intro: "Tell us the service you'd like and a few days and times that suit you. We'll confirm your appointment by phone or email.",
      buttonLabel: "Request appointment",
      phone: "(555) 010-0163",
      address: "12 High Street\nYour Town",
      hours: "Tue–Fri 9am–8pm\nSat 9am–5pm\nSun–Mon closed",
    });

  return [
    page("/", "Home", `${name}: cuts, colour, balayage and styling in a relaxed, friendly salon. Book online today.`, [
      header("home"),
      block("Hero", "hero-home", {
        layout: "photo",
        image: photo("hero"),
        imageAlt: "Stylists working with clients in front of round lit mirrors",
        eyebrow: "Hair · Colour · Beauty",
        heading: "Leave feeling like the best version of you",
        text: `At ${name}, every appointment starts with a proper conversation, then expert hands to make it happen.`,
        primaryLabel: "Book an appointment",
        primaryHref: "/book",
        secondaryLabel: "See prices",
        secondaryHref: "/services",
        highlights: [{ text: "Free consultations" }, { text: "Late appointments Tue–Fri" }, { text: "Cruelty-free products" }],
      }),
      block("Services", "services-home", {
        heading: "Our most-loved services",
        intro: "Prices are a guide. We'll confirm yours at your consultation.",
        items: SERVICES.slice(0, 3),
        ctaLabel: "Full price list",
        ctaHref: "/services",
      }),
      block("Gallery", "gallery-home", { heading: "Fresh from the chair", intro: "Real colour, cuts and styles, made to suit the person wearing them.", images: LOOKS }),
      block("Stats", "stats-home", { heading: "", items: STATS }),
      stylist("stylist-home", true),
      reviews("reviews-home"),
      booking("contact-home"),
      footer("home"),
    ]),
    page("/services", "Services", `Cuts, colour, balayage, treatments and bridal styling at ${name}, with prices.`, [
      header("services"),
      block("Hero", "hero-services", {
        layout: "split",
        image: photo("colour"),
        imageAlt: "Two colourists applying colour to a client's hair",
        eyebrow: "Services & prices",
        heading: "Something for every hair day",
        text: "From a quick trim to a complete change, every service starts with a consultation so you know exactly what you're getting and what it costs.",
        primaryLabel: "Book now",
        primaryHref: "/book",
        secondaryLabel: "",
        secondaryHref: "/book",
        highlights: [{ text: "Free 15-minute consultations" }, { text: "Patch tests for new colour clients" }],
      }),
      block("Services", "services-services", { heading: "Price list", intro: "Prices depend on hair length and thickness. Ask us for a personal quote.", items: SERVICES, ctaLabel: "Book an appointment", ctaHref: "/book" }),
      block("Gallery", "gallery-services", {
        heading: "The salon experience",
        intro: "",
        images: [
          { image: photo("wash"), alt: "Client relaxing at the basin during a hair wash", caption: "Relaxing wash & scalp massage" },
          { image: photo("blowdry"), alt: "Stylist blow-drying a client's hair with a round brush", caption: "Blow-dry finish" },
          { image: photo("salon-chairs"), alt: "Bright salon with rose-pink styling chairs", caption: "Our styling floor" },
        ],
      }),
      footer("services"),
    ]),
    page("/gallery", "Gallery", `See cuts, colour and styles created at ${name}.`, [
      header("gallery"),
      block("Gallery", "gallery-gallery", { heading: "Our work", intro: "A few favourite looks from our chairs. Follow along for more.", images: LOOKS }),
      reviews("reviews-gallery"),
      booking("contact-gallery", "Love a look? Let's create yours"),
      footer("gallery"),
    ]),
    page("/about", "About", `Meet the team at ${name}.`, [
      header("about"),
      stylist("stylist-about", false),
      block("Stats", "stats-about", { heading: "", items: STATS }),
      block("Gallery", "gallery-about", {
        heading: "Inside the salon",
        intro: "Calm, bright and easy to find, with great coffee while you wait.",
        images: [
          { image: photo("salon-mirrors"), alt: "Salon styling stations with round mirrors on a dark wall", caption: "" },
          { image: photo("salon-chairs"), alt: "Bright salon with rose-pink styling chairs", caption: "" },
          { image: photo("wash"), alt: "Client relaxing at the basin during a hair wash", caption: "" },
        ],
      }),
      footer("about"),
    ]),
    page("/book", "Book", `Book an appointment at ${name}. Call, email or send a request online.`, [
      header("book"),
      booking("contact-book", "Request an appointment"),
      block("ServiceArea", "area-book", { heading: "Finding us", intro: "We're on the High Street, a short walk from the bus stop, with parking nearby.", areas: [] }),
      footer("book"),
    ]),
  ];
}

export const hairSalonTemplate: SiteTemplate = {
  id: "hair-salon",
  name: "Hair & Beauty Salon",
  category: "Health & beauty",
  description: "For hair salons, barbers, and nail and beauty studios, with a price list and gallery.",
  theme: { primaryColor: "#9d174d", backgroundColor: "#fdf6f3", fontPair: "Elegant", radius: "large" },
  pages,
};
