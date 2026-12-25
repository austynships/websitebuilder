// Seeds one owner and two published sites (demo, acme). Safe to run again.
// Usage: pnpm seed   (reads .env.local)
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

const OWNER_EMAIL = "seed-owner@example.com";

const SITES = [
  {
    subdomain: "demo",
    name: "Demo Plumbing Co.",
    theme: { primaryColor: "#1d4ed8", backgroundColor: "#f8fafc" },
  },
  {
    subdomain: "acme",
    name: "Acme Roofing",
    theme: { primaryColor: "#b91c1c", backgroundColor: "#fff7ed" },
  },
];

async function findOrCreateOwner(): Promise<string> {
  const db = supabaseAdmin();
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email === OWNER_EMAIL);
    if (found) return found.id;
    if (data.users.length < 200) break;
  }
  // Random password that is never shown: this account is not meant for login.
  const { data, error } = await db.auth.admin.createUser({
    email: OWNER_EMAIL,
    password: randomBytes(24).toString("base64url"),
    email_confirm: true,
  });
  if (error) throw error;
  return data.user.id;
}

async function main() {
  const ownerId = await findOrCreateOwner();
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin()
    .from("sites")
    .upsert(
      SITES.map((s) => ({
        owner_id: ownerId,
        name: s.name,
        subdomain: s.subdomain,
        draft_theme: s.theme,
        published_theme: s.theme,
        status: "active",
        published_at: now,
        first_published_at: now,
      })),
      { onConflict: "subdomain" },
    )
    .select("id, subdomain");
  if (error) throw error;
  for (const s of data ?? []) console.log(`seeded ${s.subdomain} (${s.id})`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
