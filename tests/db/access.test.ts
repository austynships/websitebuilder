// Access-rule tests (PRD 7 "Access rules", Milestone 2 "Done when").
// Runs against the LOCAL Supabase stack (`pnpm db:start`), using two real
// users who sign in with the publishable key, exactly like the app does.
// Skipped when .env.local doesn't point at a local stack, so it can never
// touch the hosted database.

import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
const isLocal = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) && !!publishable && !!secret;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!isLocal)("access rules (two users, local database)", () => {
  const admin = createClient(url, secret, opts);
  const anon = createClient(url, publishable, opts);
  const run = randomUUID().slice(0, 8);
  const users: { id: string; client: SupabaseClient; siteId: string; pageId: string; homeId: string; submissionId: string }[] = [];

  async function makeUser(label: string, plan?: "pro") {
    const email = `access-${label}-${run}@example.com`;
    const password = `pw-${randomUUID()}`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    const id = data.user.id;

    const { data: siteId, error: siteError } = await admin.rpc("create_site", {
      p_owner: id,
      p_name: `Site ${label}`,
      p_subdomain: `access-${label}-${run}`,
      p_max_sites: 1,
      p_theme: {},
      p_pages: [{ path: "/", title: "Home" }, { path: "/about", title: "About" }],
    });
    if (siteError) throw siteError;
    const { data: pages } = await admin.from("pages").select("id, path").eq("site_id", siteId);
    const { data: sub } = await admin
      .from("form_submissions")
      .insert({ site_id: siteId, page_path: "/", data: { name: "Visitor", message: `for ${label}` } })
      .select("id")
      .single();
    await admin.from("subscriptions").insert({ user_id: id, plan: plan ?? "free", status: plan ? "active" : "inactive" });
    // Domains need a Pro owner (database rule since Milestone 6).
    if (plan === "pro") {
      const { error: domainError } = await admin
        .from("domains")
        .insert({ site_id: siteId, hostname: `access-${label}-${run}.example.com`, role: "primary", status: "pending_dns" });
      if (domainError) throw domainError;
    }

    const client = createClient(url, publishable, opts);
    const { error: signInError } = await client.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
    return {
      id,
      client,
      siteId: siteId as string,
      homeId: pages!.find((p) => p.path === "/")!.id,
      pageId: pages!.find((p) => p.path === "/about")!.id,
      submissionId: sub!.id,
    };
  }

  beforeAll(async () => {
    // A and B are Pro so they can own domains; C stays on Free.
    users.push(await makeUser("a", "pro"), await makeUser("b", "pro"), await makeUser("c"));
  }, 30_000);

  afterAll(async () => {
    for (const u of users) await admin.auth.admin.deleteUser(u.id); // cascades to their sites
  });

  const A = () => users[0];
  const B = () => users[1];
  const C = () => users[2];

  // --- User A can't read user B's data ------------------------------------

  it("each user reads only their own rows", async () => {
    for (const table of ["sites", "pages", "domains", "form_submissions", "subscriptions"] as const) {
      const { data, error } = await A().client.from(table).select("*");
      expect(error, table).toBeNull();
      const owner = table === "sites" ? "id" : table === "subscriptions" ? "user_id" : "site_id";
      const mine = table === "subscriptions" ? A().id : A().siteId;
      expect(data!.length, table).toBeGreaterThan(0);
      expect(data!.every((r) => r[owner] === mine), table).toBe(true);
    }
  });

  it("looking up B's rows by id returns nothing", async () => {
    expect((await A().client.from("sites").select("id").eq("id", B().siteId)).data).toEqual([]);
    expect((await A().client.from("pages").select("id").eq("site_id", B().siteId)).data).toEqual([]);
    expect((await A().client.from("form_submissions").select("id").eq("id", B().submissionId)).data).toEqual([]);
    expect((await A().client.from("subscriptions").select("user_id").eq("user_id", B().id)).data).toEqual([]);
  });

  // --- User A can't change user B's data ----------------------------------

  it("updates and deletes aimed at B's rows change nothing", async () => {
    const c = A().client;
    expect((await c.from("sites").update({ name: "hacked" }).eq("id", B().siteId).select()).data).toEqual([]);
    expect((await c.from("pages").update({ title: "hacked" }).eq("id", B().pageId).select()).data).toEqual([]);
    expect((await c.from("pages").delete().eq("id", B().pageId)).error?.code).toBe("42501");
    expect((await c.rpc("delete_page", { p_page: B().pageId })).error?.code).toBe("P0002");
    expect((await c.from("form_submissions").update({ read_at: new Date().toISOString() }).eq("id", B().submissionId).select()).data).toEqual([]);
    expect((await c.from("form_submissions").delete().eq("id", B().submissionId).select()).data).toEqual([]);

    const { data: site } = await admin.from("sites").select("name").eq("id", B().siteId).single();
    expect(site!.name).toBe("Site b");
    const { count } = await admin.from("form_submissions").select("id", { count: "exact", head: true }).eq("id", B().submissionId);
    expect(count).toBe(1);
  });

  it("A can't add a page to B's site or move B's site to themselves", async () => {
    const c = A().client;
    expect((await c.from("pages").insert({ site_id: B().siteId, path: "/x", title: "x" })).error).not.toBeNull();
    expect((await c.from("sites").update({ owner_id: A().id } as never).eq("id", B().siteId)).error).not.toBeNull();
  });

  // --- Users can't change their own plan, site status or domain status ----

  it("can't change their own plan or subscription", async () => {
    const c = C().client;
    const { error } = await c.from("subscriptions").update({ plan: "pro", status: "active" }).eq("user_id", C().id);
    expect(error?.code).toBe("42501");
    expect((await c.from("subscriptions").insert({ user_id: C().id, plan: "pro" })).error).not.toBeNull();
    expect((await c.from("subscriptions").delete().eq("user_id", C().id)).error?.code).toBe("42501");
    const { data } = await admin.from("subscriptions").select("plan, status").eq("user_id", C().id).single();
    expect(data).toEqual({ plan: "free", status: "inactive" });
  });

  it("can't change their own site status, owner or published fields", async () => {
    const c = A().client;
    for (const patch of [{ status: "active" }, { published_at: new Date().toISOString() }, { published_theme: {} }, { subdomain: "new-name" }, { owner_id: B().id }]) {
      const { error } = await c.from("sites").update(patch as never).eq("id", A().siteId);
      expect(error?.code, JSON.stringify(patch)).toBe("42501");
    }
    const { data } = await admin.from("sites").select("status, published_at, subdomain").eq("id", A().siteId).single();
    expect(data!.status).toBe("active");
    expect(data!.published_at).toBeNull();
  });

  it("can't change their own domain status or add domains directly", async () => {
    const c = A().client;
    expect((await c.from("domains").update({ status: "active" }).eq("site_id", A().siteId)).error?.code).toBe("42501");
    expect((await c.from("domains").insert({ site_id: A().siteId, hostname: `x-${run}.example.com`, role: "primary" })).error?.code).toBe("42501");
    expect((await c.from("domains").delete().eq("site_id", A().siteId)).error?.code).toBe("42501");
    const { data } = await admin.from("domains").select("status").eq("site_id", A().siteId).single();
    expect(data!.status).toBe("pending_dns");
  });

  it("can't write published page content or bypass the plan limit", async () => {
    const c = A().client;
    for (const patch of [{ published_data: { hacked: true } }, { published_path: "/x" }, { published_at: new Date().toISOString() }, { deleted_at: null }]) {
      expect((await c.from("pages").update(patch as never).eq("id", A().pageId)).error?.code, JSON.stringify(patch)).toBe("42501");
    }
    expect((await c.rpc("publish_site", { p_site: A().siteId, p_versions: {} })).error).not.toBeNull();
    expect((await c.rpc("unpublish_site", { p_site: A().siteId })).error).not.toBeNull();
    expect((await c.from("sites").insert({ owner_id: A().id, name: "Extra", subdomain: `extra-${run}` } as never)).error?.code).toBe("42501");
    expect((await c.rpc("create_site", { p_owner: A().id, p_name: "x", p_subdomain: `rpc-${run}`, p_max_sites: 99, p_theme: {}, p_pages: [] })).error).not.toBeNull();
  });

  it("can't delete their home page, but can edit safe fields of their own rows", async () => {
    const c = A().client;
    expect((await c.rpc("delete_page", { p_page: A().homeId })).error?.code).toBe("23514");
    expect((await c.from("sites").update({ name: "Renamed" }).eq("id", A().siteId).select("name")).data).toEqual([{ name: "Renamed" }]);
    expect((await c.from("pages").update({ title: "About us" }).eq("id", A().pageId).select("title")).data).toEqual([{ title: "About us" }]);
    expect((await c.from("form_submissions").update({ read_at: new Date().toISOString() }).eq("id", A().submissionId).select("id")).data).toHaveLength(1);
  });

  // --- Anonymous users and internal tables --------------------------------

  it("publish copies drafts in one go; deletes and renames wait for it", async () => {
    const c = A().client;
    const { data: pages } = await admin.from("pages").select("id, draft_version").eq("site_id", A().siteId);
    const versions = Object.fromEntries(pages!.map((p) => [p.id, p.draft_version]));

    // A stale version is refused and nothing is published.
    const stale = { ...versions, [A().homeId]: versions[A().homeId] - 1 };
    expect((await admin.rpc("publish_site", { p_site: A().siteId, p_versions: stale })).error?.code).toBe("40001");
    expect((await admin.from("sites").select("published_at").eq("id", A().siteId).single()).data!.published_at).toBeNull();

    expect((await admin.rpc("publish_site", { p_site: A().siteId, p_versions: versions })).error).toBeNull();
    const live = await admin.from("pages").select("path, published_path, published_title, title").eq("id", A().pageId).single();
    expect(live.data!.published_path).toBe(live.data!.path);
    expect(live.data!.published_title).toBe(live.data!.title);

    // Rename and delete in the draft: the live address stays until the next publish.
    await c.from("pages").update({ path: "/renamed" }).eq("id", A().pageId);
    expect((await admin.from("pages").select("published_path").eq("id", A().pageId).single()).data!.published_path).toBe(live.data!.path);
    expect((await c.rpc("delete_page", { p_page: A().pageId })).error).toBeNull();
    const pending = await admin.from("pages").select("deleted_at, published_at").eq("id", A().pageId).single();
    expect(pending.data!.deleted_at).not.toBeNull();
    expect(pending.data!.published_at).not.toBeNull();

    const { data: after } = await admin.from("pages").select("id, draft_version").eq("site_id", A().siteId).is("deleted_at", null);
    expect((await admin.rpc("publish_site", { p_site: A().siteId, p_versions: Object.fromEntries(after!.map((p) => [p.id, p.draft_version])) })).error).toBeNull();
    expect((await admin.from("pages").select("id").eq("id", A().pageId).maybeSingle()).data).toBeNull();

    expect((await admin.rpc("unpublish_site", { p_site: A().siteId })).error).toBeNull();
    expect((await admin.from("sites").select("published_at").eq("id", A().siteId).single()).data!.published_at).toBeNull();
  });

  it("anonymous users get no table access", async () => {
    for (const table of ["sites", "pages", "domains", "form_submissions", "subscriptions", "stripe_events", "abuse_reports", "waitlist_signups", "rate_limits"]) {
      const { error } = await anon.from(table).select("*").limit(1);
      expect(error?.code, table).toBe("42501");
    }
  });

  it("signed-in users can't touch internal tables", async () => {
    for (const table of ["stripe_events", "abuse_reports", "waitlist_signups", "rate_limits"]) {
      const { error } = await A().client.from(table).select("*").limit(1);
      expect(error?.code, table).toBe("42501");
    }
  });

  // --- Plan limit enforced atomically -------------------------------------

  it("create_site refuses to go over the plan limit, even when called twice at once", async () => {
    const call = (n: number) =>
      admin.rpc("create_site", { p_owner: B().id, p_name: "More", p_subdomain: `more-${n}-${run}`, p_max_sites: 2, p_theme: {}, p_pages: [] });
    const results = await Promise.all([call(1), call(2), call(3)]);
    expect(results.filter((r) => !r.error)).toHaveLength(1); // B had 1, limit 2
    expect(results.filter((r) => r.error?.message.includes("site_limit_reached"))).toHaveLength(2);
  });
});
