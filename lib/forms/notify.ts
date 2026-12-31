import "server-only";
import { publicEnv } from "@/lib/env/public";
import { serverEnv } from "@/lib/env/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { SubmissionData } from "./schema";

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/**
 * Emails a new submission to the site owner through Resend. Runs after the
 * submission is saved; any failure is logged and the submission is kept.
 */
export async function emailOwner(input: {
  submissionId: string;
  siteId: string;
  siteName: string;
  host: string;
  pagePath: string;
  data: SubmissionData;
}): Promise<void> {
  try {
    const env = serverEnv();
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
      console.warn("Form email skipped: RESEND_API_KEY or EMAIL_FROM is not set.");
      return;
    }

    const db = supabaseAdmin();
    const { data: site, error } = await db.from("sites").select("owner_id").eq("id", input.siteId).single<{ owner_id: string }>();
    if (error) throw new Error(`Owner lookup failed: ${error.message}`);
    const { data: owner, error: userError } = await db.auth.admin.getUserById(site.owner_id);
    if (userError) throw new Error(`Owner lookup failed: ${userError.message}`);
    const to = owner.user?.email;
    if (!to) throw new Error("The site owner has no email address.");

    const { data } = input;
    const dashboard = `https://${publicEnv().NEXT_PUBLIC_APP_HOST}/dashboard/sites/${input.siteId}`;
    const text = [
      `You have a new enquiry from your website ${input.host}.`,
      "",
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      ...(data.phone ? [`Phone: ${data.phone}`] : []),
      `Page: ${input.pagePath}`,
      "",
      data.message,
      "",
      "---",
      `Reply to this email to answer ${data.name} directly.`,
      `See all your enquiries: ${dashboard}`,
    ].join("\n");

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        // A retried call for the same submission never sends twice.
        "Idempotency-Key": `submission-${input.submissionId}`,
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        reply_to: data.email,
        subject: oneLine(`New enquiry from ${data.name} · ${input.siteName}`).slice(0, 200),
        text,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { name?: string; message?: string } | null;
      throw new Error(`Resend returned ${res.status}${body?.name ? ` (${body.name}: ${body.message ?? ""})` : ""}`);
    }
  } catch (err) {
    // The submission is already saved and shows in the dashboard.
    console.error("Form email failed for submission", input.submissionId, err instanceof Error ? err.message : err);
  }
}
