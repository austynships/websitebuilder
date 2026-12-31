import { after, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env/public";
import { emailOwner } from "@/lib/forms/notify";
import { parseSubmission, resultAnchor, returnPath } from "@/lib/forms/schema";
import { classifyHost, normalizeHost } from "@/lib/hosts";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { resolveHost } from "@/lib/sites/public";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Public contact-form endpoint (PRD 8.10). Reachable only on customer hosts;
// the site comes from the request's host, never from the form.

const MAX_BODY_BYTES = 32_000;

function plain(status: number, text: string): Response {
  return new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" } });
}

/** Sends the visitor back to the page, scrolled to the form's result message. */
function back(path: string, anchor: string): Response {
  return new Response(null, { status: 303, headers: { Location: `${path}#${anchor}`, "cache-control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const env = publicEnv();
  const host = normalizeHost(request.headers.get("host"));
  const target = classifyHost(host, { appHost: env.NEXT_PUBLIC_APP_HOST, sitesRoot: env.NEXT_PUBLIC_SITES_ROOT });
  if (target.kind !== "subdomain" && target.kind !== "custom") return plain(404, "Not found");

  // Browsers send Origin on form posts; refuse posts from other sites' pages.
  const origin = request.headers.get("origin");
  if (origin && origin !== "null") {
    let originHost: string | null = null;
    try {
      originHost = normalizeHost(new URL(origin).host);
    } catch {
      originHost = null;
    }
    if (originHost !== target.host) return plain(403, "Forbidden");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return plain(413, "Too large");

  const resolved = await resolveHost(target.host);
  if (resolved.type !== "site") return plain(404, "Not found");
  const site = resolved.site;
  const path = returnPath(request.headers.get("referer"), target.host);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return back(path, "contact");
  }
  const parsed = parseSubmission(form);
  if (!parsed.ok) return back(path, resultAnchor(parsed.formId, "error"));

  try {
    const ip = await clientIpHash();
    const allowed =
      (await rateLimit(`form:ip:${ip}:site:${site.id}`, 5, 600)) && (await rateLimit(`form:site:${site.id}`, 200, 86_400));
    if (!allowed) return back(path, resultAnchor(parsed.formId, "error"));

    const { data: saved, error } = await supabaseAdmin()
      .from("form_submissions")
      .insert({ site_id: site.id, page_path: path, data: parsed.data, is_spam: parsed.spam })
      .select("id")
      .single<{ id: string }>();
    if (error) throw new Error(error.message);

    if (!parsed.spam) {
      after(() =>
        emailOwner({ submissionId: saved.id, siteId: site.id, siteName: site.name, host: target.host, pagePath: path, data: parsed.data }),
      );
    }
  } catch (err) {
    console.error("Form submission failed:", err instanceof Error ? err.message : err);
    return back(path, resultAnchor(parsed.formId, "error"));
  }

  return back(path, resultAnchor(parsed.formId, "sent"));
}
