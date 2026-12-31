import "server-only";
import Stripe from "stripe";
import { requireEnv } from "@/lib/env/server";

// The Stripe client. The API version is the one this SDK release is built
// for (stripe@23.4.0: 2026-12-16.endive); upgrade both together.
let client: Stripe | undefined;

export function stripe(): Stripe {
  client ??= new Stripe(requireEnv("STRIPE_SECRET_KEY").STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 20_000 });
  return client;
}

/** True when the keys checkout needs are set. */
export function billingConfigured(): boolean {
  try {
    requireEnv("STRIPE_SECRET_KEY", "STRIPE_PRO_PRICE_ID");
    return true;
  } catch {
    return false;
  }
}
