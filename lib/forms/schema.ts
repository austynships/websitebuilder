import { z } from "zod";

// What the public contact form sends, and how the endpoint reads it.
// Field names match components/blocks/contact-form.tsx.

/** Hidden from people; bots that fill it in are saved as spam and not emailed. */
export const CONTACT_HONEYPOT = "company_website";
/** Hidden field naming the form, so the visitor is sent back to the right one. */
export const CONTACT_FORM_ID = "form_id";

// Postgres jsonb rejects NUL characters; other control characters except
// tab and newlines are dropped too.
const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim() : v);
const field = (max: number, label: string) =>
  z.preprocess(clean, z.string({ error: `${label} is required.` }).min(1, `${label} is required.`).max(max, `${label} is too long.`));
const optionalField = (max: number, label: string) =>
  z.preprocess((v) => (clean(v) === "" ? undefined : clean(v)), z.string().max(max, `${label} is too long.`).optional());

export const submissionSchema = z.object({
  name: field(100, "Name"),
  email: z.preprocess(clean, z.email("Enter a valid email address.").max(254)),
  phone: optionalField(40, "Phone"),
  message: field(5000, "Message"),
});

export type SubmissionData = z.infer<typeof submissionSchema>;

const FORM_ID = /^[A-Za-z0-9_-]{1,100}$/;

export type ParsedForm =
  | { ok: true; spam: boolean; formId: string | null; data: SubmissionData }
  | { ok: false; formId: string | null; message: string };

export function parseSubmission(form: FormData): ParsedForm {
  const rawId = form.get(CONTACT_FORM_ID);
  const formId = typeof rawId === "string" && FORM_ID.test(rawId) ? rawId : null;
  const honeypot = form.get(CONTACT_HONEYPOT);
  const result = submissionSchema.safeParse({
    name: form.get("name") ?? undefined,
    email: form.get("email") ?? undefined,
    phone: form.get("phone") ?? undefined,
    message: form.get("message") ?? undefined,
  });
  if (!result.success) return { ok: false, formId, message: result.error.issues[0]?.message ?? "Invalid form." };
  return { ok: true, spam: typeof honeypot === "string" && honeypot.trim() !== "", formId, data: result.data };
}

/**
 * The page to send the visitor back to: the path of the Referer when it is
 * on the same host, else the home page. Never another host.
 */
export function returnPath(referer: string | null, host: string): string {
  if (!referer) return "/";
  try {
    const url = new URL(referer);
    const refHost = url.hostname.toLowerCase().replace(/\.+$/, "");
    if (refHost !== host) return "/";
    const path = url.pathname;
    if (!path.startsWith("/") || path.startsWith("//") || path.length > 200) return "/";
    return path;
  } catch {
    return "/";
  }
}

/** Element ids on the contact form that show the result (CSS :target). */
export function resultAnchor(formId: string | null, outcome: "sent" | "error"): string {
  return formId ? `cf-${formId}-${outcome}` : "contact";
}
