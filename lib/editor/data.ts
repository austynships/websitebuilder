import "server-only";
import type { Data } from "@puckeditor/core";
import { z } from "zod";
import type { BlockProps } from "@/components/blocks/render-config";
import { requireUser } from "@/lib/auth/session";
import { parseTheme } from "@/lib/sites/theme";
import { createClient } from "@/lib/supabase/server";
import type { EditorPage } from "./actions";
import { toDraft } from "./schema";

/** Everything the editor needs for one page, or null if the site isn't the user's. */
export async function getEditorData(siteId: string, pageId: string | undefined) {
  await requireUser();
  if (!z.uuid().safeParse(siteId).success) return null;
  const supabase = await createClient();
  const [site, pages] = await Promise.all([
    supabase.from("sites").select("id, name, draft_theme").eq("id", siteId).maybeSingle(),
    supabase.from("pages").select("id, path, title, meta_description, sort_order").eq("site_id", siteId).is("deleted_at", null).order("sort_order").order("created_at"),
  ]);
  if (site.error || pages.error) throw new Error(`Editor load failed: ${(site.error ?? pages.error)?.message}`);
  if (!site.data || !pages.data?.length) return null;

  const list: EditorPage[] = pages.data.map((p) => ({ id: p.id, path: p.path, title: p.title, metaDescription: p.meta_description ?? "", sortOrder: p.sort_order }));
  const chosen = list.find((p) => p.id === pageId) ?? list.find((p) => p.path === "/") ?? list[0];
  const { data: page, error } = await supabase.from("pages").select("id, draft_data, draft_version").eq("id", chosen.id).single();
  if (error) throw new Error(`Page load failed: ${error.message}`);

  return {
    site: { id: site.data.id, name: site.data.name, theme: parseTheme(site.data.draft_theme) },
    pages: list,
    page: { id: page.id, version: page.draft_version as number, data: toDraft(page.draft_data) as unknown as Data<BlockProps> },
  };
}

/** The saved draft of one page, by its address, for the owner's preview. */
export async function getPreviewData(siteId: string, path: string) {
  await requireUser();
  if (!z.uuid().safeParse(siteId).success) return null;
  const supabase = await createClient();
  const [site, pages] = await Promise.all([
    supabase.from("sites").select("id, name, draft_theme").eq("id", siteId).maybeSingle(),
    supabase.from("pages").select("id, path, title, draft_data").eq("site_id", siteId).is("deleted_at", null).order("sort_order").order("created_at"),
  ]);
  if (site.error || pages.error) throw new Error(`Preview load failed: ${(site.error ?? pages.error)?.message}`);
  if (!site.data || !pages.data?.length) return null;
  const page = pages.data.find((p) => p.path === path);
  return {
    site: { id: site.data.id, name: site.data.name, theme: parseTheme(site.data.draft_theme) },
    pages: pages.data.map((p) => ({ id: p.id, path: p.path, title: p.title })),
    page: page ? { id: page.id, path: page.path, title: page.title, data: toDraft(page.draft_data) as unknown as Data<BlockProps> } : null,
  };
}
