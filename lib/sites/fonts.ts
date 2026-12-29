import {
  Cormorant_Garamond,
  Inter,
  Montserrat,
  Mulish,
  Nunito,
  Nunito_Sans,
  Open_Sans,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Source_Sans_3,
} from "next/font/google";
import type { Theme } from "./theme";

// The five font pairs (PRD 8.3), self-hosted by next/font. preload is off:
// a site only downloads the pair it actually uses.

// next/font reads these options at build time, so each call is written out in full.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", preload: false, weight: ["600", "700", "800"], variable: "--font-site-jakarta" });
const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600"], variable: "--font-site-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", preload: false, weight: ["600", "700", "800"], variable: "--font-site-playfair" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600"], variable: "--font-site-source" });
const nunito = Nunito({ subsets: ["latin"], display: "swap", preload: false, weight: ["700", "800", "900"], variable: "--font-site-nunito" });
const nunitoSans = Nunito_Sans({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600"], variable: "--font-site-nunito-sans" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", preload: false, weight: ["700", "800", "900"], variable: "--font-site-montserrat" });
const openSans = Open_Sans({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600"], variable: "--font-site-open-sans" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], display: "swap", preload: false, weight: ["500", "600", "700"], variable: "--font-site-cormorant" });
const mulish = Mulish({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "500", "600"], variable: "--font-site-mulish" });

type Font = { variable: string; style: { fontFamily: string } };
const PAIRS: Record<Theme["fontPair"], { heading: Font; body: Font }> = {
  Modern: { heading: jakarta, body: inter },
  Classic: { heading: playfair, body: sourceSans },
  Friendly: { heading: nunito, body: nunitoSans },
  Bold: { heading: montserrat, body: openSans },
  Elegant: { heading: cormorant, body: mulish },
};

/** Class names that load the pair, and CSS variables naming its families. */
export function fontPair(name: Theme["fontPair"]) {
  const pair = PAIRS[name] ?? PAIRS.Modern;
  return {
    className: `${pair.heading.variable} ${pair.body.variable}`,
    vars: {
      "--site-font-heading": pair.heading.style.fontFamily,
      "--site-font-body": pair.body.style.fontFamily,
    },
  };
}
