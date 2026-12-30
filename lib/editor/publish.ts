"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env/public";
import { rateLimit } from "@/lib/rate-limit";
import { siteTag } from "@/lib/sites/public";
import { siteUrl } from "@/lib/sites/urls";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkForPublish, type PublishPage } from "./publish-schema";
import { draftSchema } from "./schema";

// Publishing (PRD 8.6). Ownership is checked with the user's own client (RLS);
// the copy to the published columns runs in one Postgres transaction that only
// server code may call. Then the site's cache tag is expired at once.

export type PublishResult =
  | { ok: true; url: string; warnings: string[] }
  | { ok: false; message: string; errors?: string[] };

const OOPS = "Something went wrong on our end. Please try again.";
const uuid = z.uuid();

async function ownedSite(siteId: string) {
  if (!uuid.safeParse(siteId).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("id, subdomain, status").eq("id", siteId).maybeSingle();
  return data;
}

export async function publishSite(siteId: string): Promise<PublishResult> {
  const user = await requireUser();
  const site = await ownedSite(siteId);
  if (!site) return { ok: false, message: "Site not found." };
  if (site.status !== "active") return { ok: false, message: "This site is suspended, so it can't be published." };
  if (!(await rateLimit(`publish:user:${user.id}`, 60, 3600))) {
    return { ok: false, message: "You've published a lot in the last hour. Please wait a few minutes and try again." };
  }

  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from("pages")
    .select("id, path, title, draft_data, draft_version")
    .eq("site_id", siteId)
    .is("deleted_at", null);
  if (error) {
    console.error("Publish read failed:", error.code, error.message);
    return { ok: false, message: OOPS };
  }

  const pages: PublishPage[] = [];
  const badDrafts: string[] = [];
  for (const row of rows ?? []) {
    const parsed = draftSchema.safeParse(row.draft_data);
    if (!parsed.success) badDrafts.push(`${row.title} page (${row.path}): its content couldn't be read. Open it in the editor and make a change.`);
    else pages.push({ id: row.id, path: row.path, title: row.title, data: parsed.data as PublishPage["data"] });
  }
  const check = checkForPublish(siteId, pages);
  const errors = [...badDrafts, ...check.errors];
  if (errors.length) return { ok: false, message: "Fix these before publishing:", errors };

  const versions = Object.fromEntries((rows ?? []).map((r) => [r.id, r.draft_version]));
  const { error: publishError } = await supabaseAdmin().rpc("publish_site", { p_site: siteId, p_versions: versions });
  if (publishError) {
    if (publishError.code === "40001") return { ok: false, message: "Your site changed while publishing. Please try again." };
    console.error("Publish failed:", publishError.code, publishError.message);
    return { ok: false, message: OOPS };
  }

  updateTag(siteTag(siteId));
  return { ok: true, url: siteUrl(`${site.subdomain}.${publicEnv().NEXT_PUBLIC_SITES_ROOT}`), warnings: check.warnings };
}

export async function unpublishSite(siteId: string): Promise<{ ok: boolean; message?: string }> {
  await requireUser();
  const site = await ownedSite(siteId);
  if (!site) return { ok: false, message: "Site not found." };
  const { error } = await supabaseAdmin().rpc("unpublish_site", { p_site: siteId });
  if (error) {
    console.error("Unpublish failed:", error.code, error.message);
    return { ok: false, message: OOPS };
  }
  updateTag(siteTag(siteId));
  return { ok: true };
}
