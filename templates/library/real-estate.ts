// "Real Estate Agent": estate agents, realtors and property managers.
//
// Photos (public/template-assets/real-estate) are from Unsplash, under the
// Unsplash License (free for commercial use, no attribution required):
//   hero            unsplash.com/photos/4vioYQ9Nn9Y
//   listing-*       unsplash.com/photos/178j8tJrNlc, _TPTXZd9mOo, 2keCPb73aQY,
//                   Id7u0EkTjBE, 08uIUe2a9XY, cUoXTLVFQ9M
//   interior-*      unsplash.com/photos/9M66C_w_ToM, VgyN_CWXQVM, WgkA3CSFrjc
//   agent           unsplash.com/photos/EV8PPQG6zxY
//   keys            unsplash.com/photos/69K2AGQc_Yw
//
// Listings, the agent and the numbers are samples (components/blocks/samples.ts):
// publishing asks the owner to replace them first.

import { block, chrome, page, sampleReviews, type SiteTemplate, type TemplatePage } from "../build";

const photo = (file: string) => `template:real-estate/${file}.webp`;

const NAV = [
  { label: "Home", href: "/" },
  { label: "Listings", href: "/listings" },
  { label: "Sell", href: "/sell" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const LISTINGS = [
  { image: photo("listing-family-home"), alt: "Grey shingled family home with a wraparound porch and lawn", status: "For sale", price: "$895,000", address: "14 Willow Lane, Northside", beds: "4", baths: "3", size: "2,850 sq ft", href: "/contact" },
  { image: photo("listing-modern-pool"), alt: "Modern white and stone house with an infinity pool", status: "New listing", price: "$1,450,000", address: "8 Harbour View Drive, Riverside", beds: "5", baths: "4", size: "3,900 sq ft", href: "/contact" },
  { image: photo("listing-starter-homes"), alt: "Row of brick family homes with driveways on a sunny street", status: "Under offer", price: "$549,000", address: "27 Maple Crescent, Oak Park", beds: "3", baths: "2", size: "1,650 sq ft", href: "/contact" },
  { image: photo("listing-white-villa"), alt: "White villa with a pool and outdoor lounge area", status: "For sale", price: "$2,100,000", address: "3 Linden Court, West End", beds: "6", baths: "5", size: "5,200 sq ft", href: "/contact" },
  { image: photo("listing-townhouse"), alt: "Contemporary townhouse with dark cladding and large windows", status: "For sale", price: "$1,095,000", address: "112 Ridgeway Road, Lakeview", beds: "4", baths: "3", size: "2,400 sq ft", href: "/contact" },
  { image: photo("listing-estate"), alt: "Modern estate home lit up at sunset with landscaped grounds", status: "Sold", price: "$3,250,000", address: "41 Summit Avenue, Downtown", beds: "6", baths: "6", size: "6,100 sq ft", href: "/contact" },
];

const STATS = [
  { value: "250+", label: "Homes sold" },
  { value: "$180M", label: "In sales" },
  { value: "18 days", label: "Average time to sell" },
  { value: "4.9★", label: "Client rating" },
];

const SERVICES = [
  { icon: "key" as const, title: "Selling your home", description: "Pricing advice backed by real local sales, professional photography and marketing that reaches serious buyers." },
  { icon: "home" as const, title: "Buying a home", description: "Find the right place faster, with local knowledge and early access to homes before they hit the portals." },
  { icon: "chart" as const, title: "Free valuations", description: "Know what your home is worth today, with a clear, written appraisal and no obligation." },
  { icon: "briefcase" as const, title: "Lettings & management", description: "Tenant finding, rent collection and maintenance handled for landlords, start to finish." },
  { icon: "shield" as const, title: "Expert negotiation", description: "We protect your price and keep your sale on track, all the way to closing day." },
  { icon: "calendar" as const, title: "Flexible viewings", description: "Accompanied viewings on evenings and weekends, so buyers see your home at its best." },
];

const SELL_STEPS = [
  { icon: "chart" as const, title: "1. Free valuation", description: "We visit, walk through your home and give you an honest price based on recent sales nearby." },
  { icon: "sparkle" as const, title: "2. Prepare & photograph", description: "Simple staging tips, then professional photos, floor plans and a video walkthrough." },
  { icon: "star" as const, title: "3. Launch to buyers", description: "Your home goes to our buyer list first, then the major portals, social media and our window." },
  { icon: "calendar" as const, title: "4. Viewings & offers", description: "We host every viewing, follow up with feedback and bring you every offer in writing." },
  { icon: "shield" as const, title: "5. Negotiate & secure", description: "We negotiate the best terms and check every buyer can actually proceed." },
  { icon: "key" as const, title: "6. Hand over the keys", description: "We chase the paperwork, keep everyone on schedule and see you through to closing day." },
];

function pages({ businessName }: { businessName: string }): TemplatePage[] {
  const { name, header, footer } = chrome(businessName, {
    nav: NAV,
    phone: "(555) 010-0156",
    email: "hello@example.com",
    ctaLabel: "Free valuation",
    ctaHref: "/contact",
    tagline: "Local property experts helping you buy, sell and let with confidence.",
    address: "22 Station Road\nYour Town",
  });

  const agent = (id: string, short: boolean) =>
    block("AgentProfile", id, {
      image: photo("agent"),
      imageAlt: "Taylor Brooks, smiling, in a light blazer outdoors",
      eyebrow: "Meet your agent",
      name: "Taylor Brooks",
      role: `Principal agent, ${name}`,
      bio: short
        ? "I've helped hundreds of local families buy and sell their homes. You'll deal with me directly from the first valuation to the day you get the keys, with honest advice and no pressure."
        : "I've helped hundreds of local families buy and sell their homes. You'll deal with me directly from the first valuation to the day you get the keys, with honest advice and no pressure.\n\nI grew up here, I know every street we cover, and I'm still friends with many of the people I've helped move. That's the kind of agent I want to be.",
      credentials: [{ text: "Licensed real estate agent" }, { text: "15 years in the local market" }, { text: "Certified negotiation expert" }, { text: "Top 1% agent, three years running" }],
      phone: "(555) 010-0156",
      email: "hello@example.com",
      ctaLabel: short ? "More about us" : "Book a free valuation",
      ctaHref: short ? "/about" : "/contact",
    });

  const reviews = (id: string) =>
    block("Testimonials", id, { heading: "Moves we've made happen", intro: "", items: sampleReviews(["a seller", "a first-time buyer", "a landlord"], "Area") });

  const valuation = (id: string, heading = "Book your free valuation") =>
    block("ContactForm", id, {
      heading,
      intro: "Tell us the address and when suits you, or ask us anything about buying, selling or letting. We'll reply within one working day.",
      buttonLabel: "Request valuation",
      phone: "(555) 010-0156",
      address: "22 Station Road\nYour Town",
      hours: "Mon–Fri 9am–6pm\nSat 9am–4pm",
    });

  return [
    page("/", "Home", `${name}: local real estate experts for buying, selling and letting. Book a free valuation.`, [
      header("home"),
      block("Hero", "hero-home", {
        layout: "photo",
        image: photo("hero"),
        imageAlt: "Modern two-storey home lit up at dusk",
        eyebrow: "Local property experts",
        heading: "Find the home that fits your next chapter",
        text: `${name} helps you sell for the right price and buy with confidence, with local knowledge, honest advice and a team that picks up the phone.`,
        primaryLabel: "Book a free valuation",
        primaryHref: "/contact",
        secondaryLabel: "Browse listings",
        secondaryHref: "/listings",
        highlights: [{ text: "Free, no-obligation valuations" }, { text: "Evening & weekend viewings" }, { text: "Independent & local" }],
      }),
      block("Stats", "stats-home", { heading: "", items: STATS }),
      block("Listings", "listings-home", {
        heading: "Featured homes",
        intro: "A few of the homes we're proud to represent right now.",
        items: LISTINGS.slice(0, 3),
        ctaLabel: "See all listings",
        ctaHref: "/listings",
      }),
      block("Services", "services-home", { heading: "How we can help", intro: "Buying, selling or letting, we're with you at every step.", items: SERVICES.slice(0, 3), ctaLabel: "Selling with us", ctaHref: "/sell" }),
      agent("agent-home", true),
      reviews("reviews-home"),
      valuation("contact-home", "What's your home worth?"),
      footer("home"),
    ]),
    page("/listings", "Listings", `Homes for sale and recently sold by ${name}.`, [
      header("listings"),
      block("Hero", "hero-listings", {
        layout: "photo",
        image: photo("interior-living"),
        imageAlt: "Bright living room with neutral furniture",
        eyebrow: "Listings",
        heading: "Homes for sale",
        text: "New homes come to our buyer list first. Tell us what you're looking for and we'll let you know before they hit the portals.",
        primaryLabel: "Join the buyer list",
        primaryHref: "/contact",
        secondaryLabel: "",
        secondaryHref: "/contact",
        highlights: [],
      }),
      block("Listings", "listings-listings", { heading: "Available now", intro: "Prices and availability change quickly. Call us for the latest.", items: LISTINGS, ctaLabel: "", ctaHref: "/contact" }),
      block("Gallery", "gallery-listings", {
        heading: "Step inside",
        intro: "A look inside some of the homes we've sold recently.",
        images: [
          { image: photo("interior-kitchen"), alt: "Modern kitchen with an island and large window", caption: "Open-plan kitchen, Riverside" },
          { image: photo("interior-lounge"), alt: "Living room with a marble fireplace and white sofas", caption: "Family lounge, West End" },
          { image: photo("interior-living"), alt: "Bright living room with neutral furniture", caption: "Living room, Northside" },
        ],
      }),
      valuation("contact-listings", "Looking for something specific?"),
      footer("listings"),
    ]),
    page("/sell", "Sell", `Selling your home with ${name}: free valuation, marketing, viewings and negotiation.`, [
      header("sell"),
      block("Hero", "hero-sell", {
        layout: "split",
        image: photo("keys"),
        imageAlt: "Agent handing over house keys after a sale",
        eyebrow: "Selling with us",
        heading: "Sell for the right price, without the stress",
        text: "Honest pricing, beautiful marketing and an agent who handles every step, from the first valuation to handing over the keys.",
        primaryLabel: "Book a free valuation",
        primaryHref: "/contact",
        secondaryLabel: "",
        secondaryHref: "/contact",
        highlights: [{ text: "No sale, no fee" }, { text: "Professional photography included" }],
      }),
      block("Services", "services-sell", { heading: "How selling works", intro: "Six clear steps, with one agent looking after you the whole way.", items: SELL_STEPS, ctaLabel: "", ctaHref: "/contact" }),
      block("Stats", "stats-sell", { heading: "Results that speak for themselves", items: STATS }),
      reviews("reviews-sell"),
      valuation("contact-sell"),
      footer("sell"),
    ]),
    page("/about", "About", `Meet the team at ${name}, your local real estate experts.`, [
      header("about"),
      agent("agent-about", false),
      block("Services", "services-about", { heading: "Everything under one roof", intro: "", items: SERVICES, ctaLabel: "", ctaHref: "/contact" }),
      block("ServiceArea", "area-about", { heading: "Areas we cover", intro: "We know these neighbourhoods street by street." }),
      footer("about"),
    ]),
    page("/contact", "Contact", `Contact ${name} for a free valuation or to arrange a viewing.`, [
      header("contact"),
      valuation("contact-contact", "Let's talk about your move"),
      block("ServiceArea", "area-contact", { heading: "Areas we cover", intro: "We know these neighbourhoods street by street." }),
      footer("contact"),
    ]),
  ];
}

export const realEstateTemplate: SiteTemplate = {
  id: "real-estate",
  name: "Real Estate Agent",
  category: "Professional services",
  description: "For estate agents, realtors and property managers, with listings and an agent profile.",
  theme: { primaryColor: "#1e3a5f", backgroundColor: "#faf8f5", fontPair: "Elegant", radius: "small" },
  pages,
};
