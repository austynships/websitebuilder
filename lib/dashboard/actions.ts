"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { DomainInputError, disconnectDomain } from "@/lib/domains/service";
import { deleteSiteImages } from "@/lib/images/storage";
import { PLANS } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { isValidSubdomain, RESERVED_SUBDOMAINS } from "@/lib/reserved";
import { hostTag, siteTag } from "@/lib/sites/public";
import { themeInputSchema } from "@/lib/sites/theme";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { copyTemplateImages, replaceTemplateImages, templateImagesIn } from "@/lib/templates/materialize";
import { DEFAULT_TEMPLATE_ID, TEMPLATES, type TemplatePage } from "@/templates";
import { getPlan, sitesRoot } from "./data";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };
export type Availability = "available" | "taken" | "reserved" | "invalid";

const OOPS = "Something went wrong on our end. Please try again.";
const uuid = z.uuid();
const siteName = z.string().trim().min(1, "Enter a name.").max(100, "Use 100 characters or fewer.");

/** Expire the public site's cache so changes show right away (Server Actions only). */
function expireSite(siteId: string, hosts: string[]) {
  updateTag(siteTag(siteId));
  for (const h of hosts) updateTag(hostTag(h));
}

// ---------------------------------------------------------------------------
// Create

export async function checkSubdomain(value: string): Promise<Availability> {
  const user = await requireUser();
  const sub = String(value ?? "").toLowerCase();
  if (RESERVED_SUBDOMAINS.includes(sub)) return "reserved";
  if (!isValidSubdomain(sub)) return "invalid";
  if (!(await rateLimit(`subcheck:user:${user.id}`, 120, 600))) return "taken";
  // Admin client: the address may belong to another user's site.
  const { data, error } = await supabaseAdmin().from("sites").select("id").eq("subdomain", sub).maybeSingle();
  if (error) throw new Error(`Availability check failed: ${error.message}`);
  return data ? "taken" : "available";
}

/**
 * Gives a new site its own copies of the template's photos. A photo that fails
 * to copy is left empty, so the owner sees a placeholder to fill in.
 */
async function copyTemplatePhotos(siteId: string, pages: TemplatePage[]) {
  const refs = templateImagesIn(pages);
  if (refs.size === 0) return;
  const map = await copyTemplateImages(siteId, refs);
  const results = await Promise.all(
    pages
      .filter((p) => templateImagesIn(p.draft_data).size > 0)
      .map((p) =>
        supabaseAdmin()
          .from("pages")
          .update({ draft_data: replaceTemplateImages(p.draft_data, map) })
          .eq("site_id", siteId)
          .eq("path", p.path),
      ),
  );
  for (const { error } of results) if (error) console.error("Template photos weren't saved to a page:", error.message);
}

export type CreateSiteState = { status: "idle" | "error"; message: string; field?: "name" | "subdomain" };

export async function createSite(_prev: CreateSiteState, form: FormData): Promise<CreateSiteState> {
  const user = await requireUser();
  const name = siteName.safeParse(form.get("name"));
  if (!name.success) return { status: "error", message: name.error.issues[0].message, field: "name" };
  const subdomain = String(form.get("subdomain") ?? "").toLowerCase();
  if (!isValidSubdomain(subdomain)) {
    return { status: "error", message: "Choose a valid address that isn't reserved.", field: "subdomain" };
  }
  const templateId = String(form.get("template") ?? "");
  const template = Object.hasOwn(TEMPLATES, templateId) ? TEMPLATES[templateId] : TEMPLATES[DEFAULT_TEMPLATE_ID];

  let allowed: boolean;
  try {
    allowed = await rateLimit(`create-site:user:${user.id}`, 10, 3600);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { status: "error", message: OOPS };
  }
  if (!allowed) return { status: "error", message: "Too many attempts. Please wait a few minutes and try again." };

  const plan = await getPlan(user);
  const pages = template.pages({ businessName: name.data });
  const { data, error } = await supabaseAdmin().rpc("create_site", {
    p_owner: user.id,
    p_name: name.data,
    p_subdomain: subdomain,
    p_max_sites: PLANS[plan].maxSites,
    p_theme: template.theme,
    p_pages: pages,
  });
  if (error) {
    if (error.message.includes("site_limit_reached")) {
      return { status: "error", message: `Your ${PLANS[plan].name} plan includes ${PLANS[plan].maxSites} site${PLANS[plan].maxSites === 1 ? "" : "s"}.` };
    }
    if (error.code === "23505") return { status: "error", message: "That address was just taken. Try another.", field: "subdomain" };
    if (error.code === "23514") return { status: "error", message: "Choose a valid address that isn't reserved.", field: "subdomain" };
    console.error("Create site failed:", error.code, error.message);
    return { status: "error", message: OOPS };
  }
  await copyTemplatePhotos(data as string, pages);
  redirect(`/dashboard/sites/${data as string}`);
}

// ---------------------------------------------------------------------------
// Settings

export async function renameSite(siteId: string, name: string): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(siteId).success) return { ok: false, message: "Site not found." };
  const parsed = siteName.safeParse(name);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const supabase = await createClient();
  // RLS limits this to the user's own site; .select() tells us if anything matched.
  const { data, error } = await supabase.from("sites").update({ name: parsed.data }).eq("id", siteId).select("id, subdomain");
  if (error) {
    console.error("Rename failed:", error.message);
    return { ok: false, message: OOPS };
  }
  if (!data?.length) return { ok: false, message: "Site not found." };
  expireSite(siteId, [`${data[0].subdomain}.${sitesRoot()}`]);
  return { ok: true, message: "Name saved." };
}

export async function saveTheme(siteId: string, theme: unknown): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(siteId).success) return { ok: false, message: "Site not found." };
  const parsed = themeInputSchema.safeParse(theme);
  if (!parsed.success) return { ok: false, message: "Those theme settings aren't valid." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("sites").update({ draft_theme: parsed.data }).eq("id", siteId).select("id");
  if (error) {
    console.error("Theme save failed:", error.message);
    return { ok: false, message: OOPS };
  }
  if (!data?.length) return { ok: false, message: "Site not found." };
  return { ok: true, message: "Theme saved. It goes live when you publish." };
}

/**
 * Deletes a site: detaches its custom domains from Vercel first (keeping
 * everything if that fails), then removes the site and its data.
 */
export async function deleteSite(siteId: string, confirm: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!uuid.safeParse(siteId).success) return { ok: false, message: "Site not found." };

  const supabase = await createClient();
  const { data: site, error } = await supabase
    .from("sites")
    .select("id, subdomain, domains(hostname, role)")
    .eq("id", siteId)
    .maybeSingle();
  if (error) return { ok: false, message: OOPS };
  if (!site) return { ok: false, message: "Site not found." };
  if (confirm !== site.subdomain) return { ok: false, message: `Type ${site.subdomain} to confirm.` };

  const domains = (site.domains ?? []) as { hostname: string; role: string }[];
  const removeError = await detachDomains(domains);
  if (removeError) return { ok: false, message: removeError };
  const imageError = await removeImages([siteId]);
  if (imageError) return { ok: false, message: imageError };

  const { error: deleteError } = await supabaseAdmin().from("sites").delete().eq("id", siteId).eq("owner_id", user.id);
  if (deleteError) {
    console.error("Delete site failed:", deleteError.message);
    return { ok: false, message: OOPS };
  }
  expireSite(siteId, [`${site.subdomain}.${sitesRoot()}`, ...domains.map((d) => d.hostname)]);
  redirect("/dashboard");
}

/** Deletes the sites' uploaded images. Returns an error message, or null. */
async function removeImages(siteIds: string[]): Promise<string | null> {
  try {
    for (const id of siteIds) await deleteSiteImages(id);
    return null;
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return "We couldn't delete the site's images, so nothing was deleted. Please try again.";
  }
}

/** Detaches primary domains (and their redirects) from Vercel. Returns an error message, or null. */
async function detachDomains(domains: { hostname: string; role: string }[]): Promise<string | null> {
  for (const d of domains.filter((x) => x.role === "primary")) {
    try {
      await disconnectDomain(d.hostname);
    } catch (err) {
      if (err instanceof DomainInputError) continue; // already gone
      console.error("Domain detach failed:", d.hostname, err instanceof Error ? err.message : err);
      return `We couldn't disconnect ${d.hostname}, so nothing was deleted. Please try again.`;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Enquiries

export async function setSubmissionRead(id: string, read: boolean): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(id).success) return { ok: false, message: "Not found." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("form_submissions")
    .update({ read_at: read ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { ok: false, message: error ? OOPS : "Not found." };
  return { ok: true };
}

export async function deleteSubmission(id: string): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(id).success) return { ok: false, message: "Not found." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("form_submissions").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, message: error ? OOPS : "Not found." };
  return { ok: true, message: "Enquiry deleted." };
}

// ---------------------------------------------------------------------------
// Account

/**
 * Deletes the account (PRD 8.1): detaches every custom domain from Vercel,
 * deletes uploaded images, then deletes the user, which cascades to their sites and all site data.
 * Images are deleted too. Cancelling the Stripe subscription is added with
 * billing (Milestone 6).
 */
export async function deleteAccount(confirmEmail: string): Promise<ActionResult> {
  const user = await requireUser();
  if (confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    return { ok: false, message: "Type your account email exactly to confirm." };
  }

  const supabase = await createClient();
  const { data: sites, error } = await supabase.from("sites").select("id, subdomain, domains(hostname, role)");
  if (error) return { ok: false, message: OOPS };

  for (const site of sites ?? []) {
    const removeError = await detachDomains((site.domains ?? []) as { hostname: string; role: string }[]);
    if (removeError) return { ok: false, message: removeError.replace("nothing was deleted", "your account wasn't deleted") };
  }

  const imageError = await removeImages((sites ?? []).map((site) => site.id));
  if (imageError) return { ok: false, message: imageError.replace("nothing was deleted", "your account wasn't deleted") };

  const { error: deleteError } = await supabaseAdmin().auth.admin.deleteUser(user.id);
  if (deleteError) {
    console.error("Delete account failed:", deleteError.message);
    return { ok: false, message: OOPS };
  }
  for (const site of sites ?? []) {
    expireSite(site.id, [`${site.subdomain}.${sitesRoot()}`, ...((site.domains ?? []) as { hostname: string }[]).map((d) => d.hostname)]);
  }
  await supabase.auth.signOut();
  redirect("/signup");
}
