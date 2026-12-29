import { Bricolage_Grotesque } from "next/font/google";

/** Brand display font for headings (landing page and dashboard). */
export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-cr-display",
});
