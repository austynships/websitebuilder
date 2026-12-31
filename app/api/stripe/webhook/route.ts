import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { stripe } from "@/lib/billing/stripe";
import { processEvent } from "@/lib/billing/webhook";
import { requireEnv } from "@/lib/env/server";
import { siteTag } from "@/lib/sites/public";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Stripe webhook (PRD 8.11): the only thing that changes a user's plan.

export async function POST(request: NextRequest) {
  let env: { STRIPE_WEBHOOK_SECRET: string; STRIPE_PRO_PRICE_ID: string };
  try {
    env = requireEnv("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRO_PRICE_ID");
  } catch {
    console.error("Stripe webhook: billing keys are not set");
    return new Response("Not configured", { status: 503 }); // Stripe retries later
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });
  // Signatures are over the exact bytes Stripe sent: read the raw body.
  const body = await request.text();

  let event;
  try {
    event = await stripe().webhooks.constructEventAsync(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    const result = await processEvent(supabaseAdmin(), event, {
      retrieveSubscription: (id) => stripe().subscriptions.retrieve(id),
      proPriceId: env.STRIPE_PRO_PRICE_ID,
    });
    // The plan decides the "Made with" link on the public site.
    for (const id of result.siteIds) revalidateTag(siteTag(id), { expire: 0 });
    return Response.json({ received: true, outcome: result.outcome });
  } catch (err) {
    console.error("Stripe webhook failed for", event.id, event.type, err instanceof Error ? err.message : err);
    return new Response("Processing failed", { status: 500 }); // Stripe retries
  }
}
