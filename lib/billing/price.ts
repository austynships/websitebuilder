import "server-only";
import { cacheLife } from "next/cache";
import { requireEnv } from "@/lib/env/server";
import { stripe } from "./stripe";

/** The Pro price as shown to customers, e.g. "$19 / month", read from Stripe. Null if unavailable. */
export async function proPriceLabel(): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  try {
    const price = await stripe().prices.retrieve(requireEnv("STRIPE_PRO_PRICE_ID").STRIPE_PRO_PRICE_ID);
    if (price.unit_amount == null) return null;
    const amount = new Intl.NumberFormat("en", {
      style: "currency",
      currency: price.currency.toUpperCase(),
      minimumFractionDigits: price.unit_amount % 100 === 0 ? 0 : 2,
    }).format(price.unit_amount / 100);
    const interval = price.recurring ? ` / ${price.recurring.interval_count > 1 ? `${price.recurring.interval_count} ` : ""}${price.recurring.interval}${price.recurring.interval_count > 1 ? "s" : ""}` : "";
    return `${amount}${interval}`;
  } catch {
    return null;
  }
}
