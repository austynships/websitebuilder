import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { applySubscription } from "./sync";

// Handles one verified Stripe event (PRD 8.11). Duplicate deliveries are
// skipped by event ID; every handled event re-reads the subscription from
// Stripe instead of trusting the event's copy, so out-of-order delivery is safe.

export type WebhookOutcome = { outcome: "duplicate" | "ignored" | "processed"; siteIds: string[] };

export type WebhookDeps = {
  retrieveSubscription: (id: string) => Promise<Stripe.Subscription>;
  proPriceId: string;
};

const SUBSCRIPTION_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : (value?.id ?? null));

/** The subscription an event is about, and any user ID it carries. */
export function subscriptionOf(event: Stripe.Event): { subscriptionId: string | null; userIdHint: string | null } {
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.mode !== "subscription") return { subscriptionId: null, userIdHint: null };
    return { subscriptionId: idOf(session.subscription), userIdHint: session.client_reference_id };
  }
  if (SUBSCRIPTION_EVENTS.has(event.type)) {
    return { subscriptionId: (event.data.object as Stripe.Subscription).id, userIdHint: null };
  }
  if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;
    return { subscriptionId: idOf(invoice.parent?.subscription_details?.subscription), userIdHint: null };
  }
  return { subscriptionId: null, userIdHint: null };
}

export async function processEvent(db: SupabaseClient, event: Stripe.Event, deps: WebhookDeps): Promise<WebhookOutcome> {
  const { data: seen, error: seenError } = await db.from("stripe_events").select("id").eq("event_id", event.id).maybeSingle();
  if (seenError) throw new Error(`Event lookup failed: ${seenError.message}`);
  if (seen) return { outcome: "duplicate", siteIds: [] };

  const { subscriptionId, userIdHint } = subscriptionOf(event);
  let siteIds: string[] = [];
  if (subscriptionId) {
    const sub = await deps.retrieveSubscription(subscriptionId);
    const result = await applySubscription(db, sub, { proPriceId: deps.proPriceId, userIdHint });
    if (!result) console.warn("Stripe event", event.id, "is for a customer we don't know:", subscriptionId);
    siteIds = result?.siteIds ?? [];
  }

  // Recorded only after the work succeeded, so a failure is retried by Stripe.
  // Re-processing is harmless: it writes the same current state again.
  const { error } = await db.from("stripe_events").insert({ event_id: event.id, type: event.type });
  if (error && error.code !== "23505") throw new Error(`Recording the event failed: ${error.message}`);

  return { outcome: subscriptionId ? "processed" : "ignored", siteIds };
}
