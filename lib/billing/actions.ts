"use server";

import { redirect } from "next/navigation";
import { appUrl } from "@/lib/app-url";
import { requireUser } from "@/lib/auth/session";
import { requireEnv } from "@/lib/env/server";
import { hasProAccess } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { billingConfigured, stripe } from "./stripe";

// Upgrade (Stripe Checkout) and manage or cancel (Customer Portal). Neither
// changes the plan: only the verified webhook does (PRD 8.11).

export type BillingState = { message: string } | null;

const OOPS = "We couldn't reach our payment provider. Please try again in a minute.";

async function account() {
  const user = await requireUser();
  const { data, error } = await supabaseAdmin()
    .from("subscriptions")
    .select("plan, status, stripe_customer_id")
    .eq("user_id", user.id)
    .maybeSingle<{ plan: string; status: string; stripe_customer_id: string | null }>();
  if (error) throw new Error(`Subscription lookup failed: ${error.message}`);
  return { user, row: data };
}

export async function startCheckout(): Promise<BillingState> {
  if (!billingConfigured()) return { message: "Upgrades aren't switched on yet. Please check back soon." };
  const { user, row } = await account();
  if (hasProAccess(row?.plan, row?.status)) return openPortal();
  if (!(await rateLimit(`billing:user:${user.id}`, 20, 3600))) return { message: "Too many attempts. Please wait a while and try again." };

  let url: string;
  try {
    let customerId = row?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe().customers.create(
        { email: user.email, metadata: { user_id: user.id } },
        { idempotencyKey: `customer-${user.id}` },
      );
      customerId = customer.id;
      // Only the customer link is stored here; plan and status come from webhooks.
      const { error } = await supabaseAdmin()
        .from("subscriptions")
        .upsert({ user_id: user.id, stripe_customer_id: customerId }, { onConflict: "user_id" });
      if (error) throw new Error(`Saving the customer failed: ${error.message}`);
    }
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: requireEnv("STRIPE_PRO_PRICE_ID").STRIPE_PRO_PRICE_ID, quantity: 1 }],
      subscription_data: { metadata: { user_id: user.id } },
      success_url: appUrl("/dashboard/account?checkout=success"),
      cancel_url: appUrl("/dashboard/account?checkout=canceled"),
    });
    if (!session.url) throw new Error("Checkout session has no URL");
    url = session.url;
  } catch (err) {
    console.error("Checkout failed:", err instanceof Error ? err.message : err);
    return { message: OOPS };
  }
  redirect(url);
}

export async function openPortal(): Promise<BillingState> {
  if (!billingConfigured()) return { message: "Billing isn't switched on yet." };
  const { user, row } = await account();
  if (!row?.stripe_customer_id) return { message: "You don't have a subscription to manage yet." };
  if (!(await rateLimit(`billing:user:${user.id}`, 20, 3600))) return { message: "Too many attempts. Please wait a while and try again." };

  let url: string;
  try {
    const session = await stripe().billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: appUrl("/dashboard/account"),
    });
    url = session.url;
  } catch (err) {
    console.error("Billing portal failed:", err instanceof Error ? err.message : err);
    return { message: OOPS };
  }
  redirect(url);
}
