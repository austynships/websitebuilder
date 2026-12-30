"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { IMAGE_BUCKET } from "@/lib/images/url";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { MAX_DRAFT_BYTES, MAX_PAGES, draftSchema, metaSchema, pageTitleSchema, pathSchema, toDraft } from "./schema";

// Editor writes. Page reads and writes use the signed-in user's client, so
// RLS and column grants decide what's allowed; these checks are the friendly layer.

const OOPS = "Something went wrong on our end. Please try again.";
const uuid = z.uuid();

export type EditorPage = { id: string; path: string; title: string; metaDescription: string; sortOrder: number };

// ---------------------------------------------------------------------------
// Saving drafts

export type SaveResult =
  | { status: "saved"; version: number }
  | { status: "conflict"; message: string }
  | { status: "error"; message: string };

/**
 * Saves a page's draft only if nobody saved since `expectedVersion`
 * (another tab or device). Never overwrites a newer draft.
 */
export async function saveDraft(pageId: string, expectedVersion: number, data: unknown): Promise<SaveResult> {
  await requireUser();
  if (!uuid.safeParse(pageId).success || !Number.isInteger(expectedVersion)) return { status: "error", message: "Page not found." };
  const parsed = draftSchema.safeParse(data);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "This page has invalid content." };
  if (JSON.stringify(parsed.data).length > MAX_DRAFT_BYTES) return { status: "error", message: "This page is too large to save. Try removing some blocks." };

  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from("pages")
    .update({ draft_data: parsed.data, draft_version: expectedVersion + 1 })
    .eq("id", pageId)
    .eq("draft_version", expectedVersion)
    .is("deleted_at", null)
    .select("draft_version");
  if (error) {
    console.error("Draft save failed:", error.code, error.message);
    return { status: "error", message: OOPS };
  }
  if (rows?.length) return { status: "saved", version: rows[0].draft_version as number };

  // Nothing matched: either the page is gone or someone saved first.
  const { data: page } = await supabase.from("pages").select("id").eq("id", pageId).is("deleted_at", null).maybeSingle();
  if (!page) return { status: "error", message: "This page no longer exists." };
  return { status: "conflict", message: "This page was changed in another tab or window." };
}

// ---------------------------------------------------------------------------
// Pages

export type PagesResult = { ok: true; pages: EditorPage[]; pageId?: string } | { ok: false; message: string };

async function listPages(siteId: string): Promise<EditorPage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pages")
    .select("id, path, title, meta_description, sort_order")
    .eq("site_id", siteId)
    .is("deleted_at", null)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Page list failed: ${error.message}`);
  return (data ?? []).map((p) => ({ id: p.id, path: p.path, title: p.title, metaDescription: p.meta_description ?? "", sortOrder: p.sort_order }));
}

function pageError(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Another page already uses that address.";
  if (error.code === "23514") return "That address isn't allowed.";
  console.error("Page change failed:", error.code, error.message);
  return OOPS;
}

const newPageSchema = z.object({ siteId: uuid, title: pageTitleSchema, path: pathSchema });

/** A new page starts with the site's own header and footer (fresh ids), copied from home. */
function starterDraft(homeData: unknown) {
  const home = toDraft(homeData);
  const pick = (type: string) => home.content.find((b) => b.type === type);
  const content = [pick("Header"), pick("Footer")]
    .filter((b) => b !== undefined)
    .map((b) => ({ ...b, props: { ...b.props, id: `${b.type}-${randomUUID()}` } }));
  return { root: { props: {} }, content };
}

export async function addPage(input: { siteId: string; title: string; path: string }): Promise<PagesResult> {
  await requireUser();
  const parsed = newPageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (parsed.data.path === "/") return { ok: false, message: "Your site already has a home page." };

  const pages = await listPages(parsed.data.siteId);
  if (pages.length === 0) return { ok: false, message: "Site not found." };
  if (pages.length >= MAX_PAGES) return { ok: false, message: `A site can have up to ${MAX_PAGES} pages.` };

  const supabase = await createClient();
  const { data: home } = await supabase.from("pages").select("draft_data").eq("site_id", parsed.data.siteId).eq("path", "/").is("deleted_at", null).maybeSingle();
  const { data, error } = await supabase
    .from("pages")
    .insert({
      site_id: parsed.data.siteId,
      path: parsed.data.path,
      title: parsed.data.title,
      meta_description: "",
      sort_order: Math.max(...pages.map((p) => p.sortOrder)) + 1,
      draft_data: starterDraft(home?.draft_data),
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: pageError(error) };
  return { ok: true, pages: await listPages(parsed.data.siteId), pageId: data.id };
}

const pageDetailsSchema = z.object({ pageId: uuid, title: pageTitleSchema, path: pathSchema, metaDescription: metaSchema });

export async function updatePageDetails(input: { pageId: string; title: string; path: string; metaDescription: string }): Promise<PagesResult> {
  await requireUser();
  const parsed = pageDetailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: current } = await supabase.from("pages").select("site_id, path").eq("id", parsed.data.pageId).is("deleted_at", null).maybeSingle();
  if (!current) return { ok: false, message: "Page not found." };
  if ((current.path === "/") !== (parsed.data.path === "/")) {
    return { ok: false, message: current.path === "/" ? "The home page's address is always /." : "Only the home page can use /." };
  }

  const { error } = await supabase
    .from("pages")
    .update({ title: parsed.data.title, path: parsed.data.path, meta_description: parsed.data.metaDescription })
    .eq("id", parsed.data.pageId);
  if (error) return { ok: false, message: pageError(error) };
  return { ok: true, pages: await listPages(current.site_id) };
}

export async function reorderPages(siteId: string, orderedIds: string[]): Promise<PagesResult> {
  await requireUser();
  if (!uuid.safeParse(siteId).success || !z.array(uuid).max(MAX_PAGES).safeParse(orderedIds).success) {
    return { ok: false, message: "Page not found." };
  }
  const pages = await listPages(siteId);
  const known = new Set(pages.map((p) => p.id));
  if (orderedIds.length !== pages.length || !orderedIds.every((id) => known.has(id))) {
    return { ok: false, message: "The page list changed. Reload and try again." };
  }
  const supabase = await createClient();
  for (const [i, id] of orderedIds.entries()) {
    const { error } = await supabase.from("pages").update({ sort_order: i }).eq("id", id);
    if (error) return { ok: false, message: pageError(error) };
  }
  return { ok: true, pages: await listPages(siteId) };
}

export async function deletePage(siteId: string, pageId: string): Promise<PagesResult> {
  await requireUser();
  if (!uuid.safeParse(siteId).success || !uuid.safeParse(pageId).success) return { ok: false, message: "Page not found." };
  const supabase = await createClient();
  const { data: page } = await supabase.from("pages").select("path").eq("id", pageId).eq("site_id", siteId).is("deleted_at", null).maybeSingle();
  if (page?.path === "/") return { ok: false, message: "The home page can't be deleted." };

  // Already gone (say, deleted from another tab) counts as done. A published
  // page stays on the live site until the next publish (see delete_page()).
  if (page) {
    const { error } = await supabase.rpc("delete_page", { p_page: pageId });
    if (error && error.code !== "P0002") return { ok: false, message: pageError(error) };
  }
  const pages = await listPages(siteId);
  if (pages.length === 0) return { ok: false, message: "Site not found." };
  return { ok: true, pages };
}

// ---------------------------------------------------------------------------
// Images

export type UploadTicket = { ok: true; path: string; token: string } | { ok: false; message: string };

/**
 * A one-time signed upload for a new image in this site's folder. The browser
 * uploads straight to Supabase Storage with it (PRD 8.8); the bucket enforces
 * size and type. Signed uploads are needed because the session cookie is HttpOnly.
 */
export async function createImageUpload(siteId: string, format: "webp" | "jpg" = "webp"): Promise<UploadTicket> {
  const user = await requireUser();
  if (!uuid.safeParse(siteId).success) return { ok: false, message: "Site not found." };

  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id").eq("id", siteId).maybeSingle();
  if (!site) return { ok: false, message: "Site not found." };

  try {
    if (!(await rateLimit(`upload:user:${user.id}`, 120, 3600))) {
      return { ok: false, message: "You've uploaded a lot of images recently. Please wait a while and try again." };
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { ok: false, message: OOPS };
  }

  // WebP normally; JPEG only for browsers that can't encode WebP (Safari).
  const path = `${siteId}/${randomUUID()}.${format === "jpg" ? "jpg" : "webp"}`;
  const { data, error } = await supabaseAdmin().storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("Signed upload failed:", error?.message);
    return { ok: false, message: OOPS };
  }
  return { ok: true, path: data.path, token: data.token };
}
