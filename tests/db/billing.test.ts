// Billing tests (Milestone 6 "Done when"): upgrade, failed payment,
// cancellation and duplicate or out-of-order webhooks, plus Free accounts
// never getting a custom domain. Webhook handling runs against the LOCAL
// Supabase stack with Stripe's side replaced by fixed subscription objects.

import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { processEvent } from "@/lib/billing/webhook";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
const isLocal = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) && !!secret;

const PRO_PRICE = "price_test_pro";
const DAY = 86_400_000;

type Sub = { id: string; customer: string; status: Stripe.Subscription.Status; userId?: string; cancelAtPeriodEnd?: boolean; periodEnd?: number };

function subscription(s: Sub): Stripe.Subscription {
  const periodEnd = s.periodEnd ?? Math.floor((Date.now() + 30 * DAY) / 1000);
  return {
    id: s.id,
    object: "subscription",
    customer: s.customer,
    status: s.status,
    metadata: s.userId ? { user_id: s.userId } : {},
    cancel_at: null,
    cancel_at_period_end: s.cancelAtPeriodEnd ?? false,
    items: { object: "list", data: [{ id: `si_${s.id}`, price: { id: PRO_PRICE }, current_period_end: periodEnd }] },
  } as unknown as Stripe.Subscription;
}

function event(type: string, object: Record<string, unknown>, id = `evt_${randomUUID()}`): Stripe.Event {
  return { id, object: "event", type, data: { object } } as unknown as Stripe.Event;
}

describe.skipIf(!isLocal)("billing webhooks (local database)", () => {
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const run = randomUUID().slice(0, 8);
  const userIds: string[] = [];
  /** What Stripe "currently" says about each subscription. */
  const stripeState = new Map<string, Stripe.Subscription>();
  let retrievals = 0;
  const deps = {
    proPriceId: PRO_PRICE,
    retrieveSubscription: async (id: string) => {
      retrievals += 1;
      const sub = stripeState.get(id);
      if (!sub) throw new Error(`No such subscription ${id}`);
      return sub;
    },
  };

  async function makeUser(label: string) {
    const { data, error } = await db.auth.admin.createUser({ email: `billing-${label}-${run}@example.com`, password: `pw-${randomUUID()}`, email_confirm: true });
    if (error) throw error;
    const userId = data.user.id;
    userIds.push(userId);
    const { data: siteId, error: siteError } = await db.rpc("create_site", {
      p_owner: userId,
      p_name: `Billing ${label}`,
      p_subdomain: `bill-${label}-${run}`,
      p_max_sites: 1,
      p_theme: {},
      p_pages: [{ path: "/", title: "Home", data: { root: { props: {} }, content: [] } }],
    });
    if (siteError) throw siteError;
    return { userId, siteId: siteId as string, customer: `cus_${label}_${run}` };
  }

  async function row(userId: string) {
    const { data, error } = await db.from("subscriptions").select("plan, status, stripe_subscription_id, cancel_at, current_period_end").eq("user_id", userId).single();
    if (error) throw error;
    return data;
  }

  async function hasPro(userId: string) {
    const { data, error } = await db.rpc("has_pro_access", { p_user: userId });
    if (error) throw error;
    return data as boolean;
  }

  async function domain(hostname: string) {
    const { data, error } = await db.from("domains").select("status, disable_after").eq("hostname", hostname).single();
    if (error) throw error;
    return data;
  }

  function set(sub: Sub) {
    stripeState.set(sub.id, subscription(sub));
  }

  beforeAll(() => {
    expect(isLocal).toBe(true);
  });

  afterAll(async () => {
    for (const id of userIds) await db.auth.admin.deleteUser(id);
  });

  it("Free accounts can't get a custom domain, even writing to the database with the service key", async () => {
    const free = await makeUser("free");
    const { error } = await db.from("domains").insert({ site_id: free.siteId, hostname: `free-${run}.example.com`, role: "primary" });
    expect(error?.code).toBe("42501");
    expect(error?.message).toContain("Pro");
    expect(await hasPro(free.userId)).toBe(false);
  });

  it("upgrade: a completed checkout turns Pro on; a duplicate delivery changes nothing", async () => {
    const u = await makeUser("upgrade");
    set({ id: `sub_up_${run}`, customer: u.customer, status: "active", userId: u.userId });
    const completed = event("checkout.session.completed", {
      id: `cs_${run}`,
      object: "checkout.session",
      mode: "subscription",
      subscription: `sub_up_${run}`,
      client_reference_id: u.userId,
    });

    const first = await processEvent(db, completed, deps);
    expect(first.outcome).toBe("processed");
    expect(first.siteIds).toEqual([u.siteId]);
    expect(await row(u.userId)).toMatchObject({ plan: "pro", status: "active", stripe_subscription_id: `sub_up_${run}` });
    expect(await hasPro(u.userId)).toBe(true);

    // Stripe delivers the same event again, after the subscription changed in Stripe.
    set({ id: `sub_up_${run}`, customer: u.customer, status: "canceled", userId: u.userId });
    const before = retrievals;
    const again = await processEvent(db, completed, deps);
    expect(again.outcome).toBe("duplicate");
    expect(retrievals).toBe(before); // not even looked at
    expect((await row(u.userId)).status).toBe("active");

    // Pro owners can attach domains.
    const { error } = await db.from("domains").insert({ site_id: u.siteId, hostname: `up-${run}.example.com`, role: "primary" });
    expect(error).toBeNull();
  });

  it("failed payment: Pro stays on while Stripe retries, ends with the grace period, and comes back on payment", async () => {
    const u = await makeUser("failed");
    const subId = `sub_fail_${run}`;
    set({ id: subId, customer: u.customer, status: "active", userId: u.userId });
    await processEvent(db, event("customer.subscription.created", { id: subId, object: "subscription" }), deps);
    const host = `fail-${run}.example.com`;
    expect((await db.from("domains").insert({ site_id: u.siteId, hostname: host, role: "primary" })).error).toBeNull();

    const invoice = (type: string) =>
      event(type, { id: `in_${randomUUID()}`, object: "invoice", parent: { type: "subscription_details", subscription_details: { subscription: subId } } });

    set({ id: subId, customer: u.customer, status: "past_due", userId: u.userId });
    expect((await processEvent(db, invoice("invoice.payment_failed"), deps)).outcome).toBe("processed");
    expect((await row(u.userId)).status).toBe("past_due");
    expect(await hasPro(u.userId)).toBe(true);
    expect((await domain(host)).disable_after).toBeNull();

    // All retries failed and Stripe marks it unpaid: Pro ends, the domain gets 7 days.
    set({ id: subId, customer: u.customer, status: "unpaid", userId: u.userId });
    await processEvent(db, invoice("invoice.payment_failed"), deps);
    expect(await hasPro(u.userId)).toBe(false);
    const graceEnd = new Date((await domain(host)).disable_after!).getTime();
    expect(Math.abs(graceEnd - (Date.now() + 7 * DAY))).toBeLessThan(60_000);
    expect((await domain(host)).status).not.toBe("disabled"); // still working during the grace period

    // The customer updates their card and pays: Pro is back and the countdown stops.
    set({ id: subId, customer: u.customer, status: "active", userId: u.userId });
    await processEvent(db, invoice("invoice.paid"), deps);
    expect(await hasPro(u.userId)).toBe(true);
    expect((await domain(host)).disable_after).toBeNull();
  });

  it("cancellation: Pro stays until the period ends, then the domain grace period starts", async () => {
    const u = await makeUser("cancel");
    const subId = `sub_cancel_${run}`;
    const periodEnd = Math.floor((Date.now() + 10 * DAY) / 1000);
    set({ id: subId, customer: u.customer, status: "active", userId: u.userId, periodEnd });
    await processEvent(db, event("customer.subscription.created", { id: subId, object: "subscription" }), deps);
    const host = `cancel-${run}.example.com`;
    expect((await db.from("domains").insert({ site_id: u.siteId, hostname: host, role: "primary" })).error).toBeNull();

    // Canceled in the Customer Portal: runs to the end of the paid period.
    set({ id: subId, customer: u.customer, status: "active", userId: u.userId, periodEnd, cancelAtPeriodEnd: true });
    await processEvent(db, event("customer.subscription.updated", { id: subId, object: "subscription" }), deps);
    expect(await hasPro(u.userId)).toBe(true);
    expect(new Date((await row(u.userId)).cancel_at!).getTime()).toBe(periodEnd * 1000);
    expect((await domain(host)).disable_after).toBeNull();

    set({ id: subId, customer: u.customer, status: "canceled", userId: u.userId, periodEnd });
    await processEvent(db, event("customer.subscription.deleted", { id: subId, object: "subscription" }), deps);
    expect(await row(u.userId)).toMatchObject({ plan: "pro", status: "canceled", cancel_at: null });
    expect(await hasPro(u.userId)).toBe(false);
    expect((await domain(host)).disable_after).not.toBeNull();
  });

  it("out of order: a late event about an old, ended subscription doesn't end a newer one", async () => {
    const u = await makeUser("order");
    set({ id: `sub_old_${run}`, customer: u.customer, status: "canceled", userId: u.userId });
    set({ id: `sub_new_${run}`, customer: u.customer, status: "active", userId: u.userId });

    await processEvent(db, event("customer.subscription.created", { id: `sub_new_${run}`, object: "subscription" }), deps);
    // Arrives late, about the old subscription.
    await processEvent(db, event("customer.subscription.deleted", { id: `sub_old_${run}`, object: "subscription" }), deps);

    expect(await row(u.userId)).toMatchObject({ status: "active", stripe_subscription_id: `sub_new_${run}` });
    expect(await hasPro(u.userId)).toBe(true);
  });

  it("finds the user from the Stripe customer when the event carries no user ID", async () => {
    const u = await makeUser("customer");
    await db.from("subscriptions").upsert({ user_id: u.userId, stripe_customer_id: u.customer }, { onConflict: "user_id" });
    set({ id: `sub_cust_${run}`, customer: u.customer, status: "active" }); // no metadata
    await processEvent(db, event("customer.subscription.updated", { id: `sub_cust_${run}`, object: "subscription" }), deps);
    expect(await hasPro(u.userId)).toBe(true);
  });

  it("records but ignores events it doesn't need", async () => {
    const e = event("customer.created", { id: "cus_x", object: "customer" });
    expect((await processEvent(db, e, deps)).outcome).toBe("ignored");
    expect((await processEvent(db, e, deps)).outcome).toBe("duplicate");
    await db.from("stripe_events").delete().eq("event_id", e.id);
  });
});

describe("webhook signatures", () => {
  const stripe = new Stripe("sk_test_not_a_real_key");
  const whsec = "whsec_test_secret_for_unit_tests";
  const payload = JSON.stringify({ id: "evt_sig", object: "event", type: "invoice.paid", data: { object: {} } });

  it("accepts the exact body Stripe signed and rejects anything else", async () => {
    const header = await stripe.webhooks.generateTestHeaderStringAsync({ payload, secret: whsec });
    await expect(stripe.webhooks.constructEventAsync(payload, header, whsec)).resolves.toMatchObject({ id: "evt_sig" });
    await expect(stripe.webhooks.constructEventAsync(payload.replace("invoice.paid", "invoice.payment_failed"), header, whsec)).rejects.toThrow();
    await expect(stripe.webhooks.constructEventAsync(payload, header, "whsec_wrong")).rejects.toThrow();
    // Re-serialized JSON (what a framework body parser would hand you) no longer matches.
    await expect(stripe.webhooks.constructEventAsync(JSON.stringify(JSON.parse(payload), null, 2), header, whsec)).rejects.toThrow();
  });
});
