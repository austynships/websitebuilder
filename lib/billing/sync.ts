import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { DOMAIN_GRACE_DAYS, hasProAccess } from "@/lib/plans";

// Writes a Stripe subscription's current state to our subscriptions table and
// starts or stops the custom-domain grace period. Called only from the
// verified webhook, with the subscription freshly fetched from Stripe, so the
// order events arrive in doesn't matter. Takes the database client as an
// argument so tests can run it against the local stack.

const STATUSES = new Set(["trialing", "active", "past_due", "canceled", "unpaid", "incomplete", "incomplete_expired", "paused"]);

export type SyncResult = { userId: string; siteIds: string[]; skipped?: "older_subscription" } | null;

const iso = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : null);

export async function applySubscription(
  db: SupabaseClient,
  sub: Stripe.Subscription,
  options: { proPriceId: string; userIdHint?: string | null },
): Promise<SyncResult> {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  let userId = sub.metadata?.user_id || options.userIdHint || null;
  if (!userId) {
    const { data, error } = await db.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle<{ user_id: string }>();
    if (error) throw new Error(`Subscription lookup failed: ${error.message}`);
    userId = data?.user_id ?? null;
  }
  if (!userId) return null;

  const { data: current, error: currentError } = await db
    .from("subscriptions")
    .select("plan, status, stripe_subscription_id")
    .eq("user_id", userId)
    .maybeSingle<{ plan: string; status: string; stripe_subscription_id: string | null }>();
  if (currentError) throw new Error(`Subscription lookup failed: ${currentError.message}`);

  const plan = sub.items.data.some((item) => item.price.id === options.proPriceId) ? "pro" : "free";
  const status = STATUSES.has(sub.status) ? sub.status : "inactive";
  const access = hasProAccess(plan, status);

  // A late event about an older, ended subscription must not undo a newer one.
  if (current?.stripe_subscription_id && current.stripe_subscription_id !== sub.id && hasProAccess(current.plan, current.status) && !access) {
    return { userId, siteIds: [], skipped: "older_subscription" };
  }

  const periodEnd = Math.max(0, ...sub.items.data.map((item) => item.current_period_end ?? 0)) || null;
  const cancelAt = sub.cancel_at ?? (sub.cancel_at_period_end ? periodEnd : null);

  const { error: upsertError } = await db.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      plan,
      status,
      current_period_end: iso(periodEnd),
      cancel_at: status === "canceled" ? null : iso(cancelAt),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (upsertError) throw new Error(`Saving the subscription failed: ${upsertError.message}`);

  const { data: sites, error: sitesError } = await db.from("sites").select("id").eq("owner_id", userId);
  if (sitesError) throw new Error(`Site lookup failed: ${sitesError.message}`);
  const siteIds = (sites ?? []).map((s: { id: string }) => s.id);

  if (siteIds.length) {
    // Pro ended: custom domains keep working for the grace period, then the daily job disables them.
    // Pro (back) on: stop any countdown.
    const query = access
      ? db.from("domains").update({ disable_after: null }).in("site_id", siteIds).not("disable_after", "is", null)
      : db
          .from("domains")
          .update({ disable_after: new Date(Date.now() + DOMAIN_GRACE_DAYS * 86_400_000).toISOString() })
          .in("site_id", siteIds)
          .neq("status", "disabled")
          .is("disable_after", null);
    const { error } = await query;
    if (error) throw new Error(`Updating domain grace periods failed: ${error.message}`);
  }

  return { userId, siteIds };
}
