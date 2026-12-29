import type { Metadata } from "next";
import { Landing } from "@/components/marketing/landing";

const marketingHost = process.env.NEXT_PUBLIC_MARKETING_HOST;
const title = "ClickRockets: launch your business website at rocket speed";
const description =
  "The website builder for local businesses and agencies. Pick a design, add your details and go live on your own domain. Join the waitlist.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  // The same page is served on the app host until the dashboard exists; point search engines at the root domain.
  ...(marketingHost ? { alternates: { canonical: `https://${marketingHost}/` } } : {}),
  openGraph: { title, description, type: "website", siteName: "ClickRockets" },
  twitter: { card: "summary", title, description },
};

export default function Home() {
  return <Landing />;
}
