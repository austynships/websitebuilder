import { z } from "zod";

export type WaitlistState = {
  status: "idle" | "success" | "error";
  message: string;
  /** What was typed, so the field keeps it after an error (React resets forms after an action). */
  email?: string;
};

export const initialWaitlistState: WaitlistState = { status: "idle", message: "" };

export const HONEYPOT_FIELD = "company_website";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.")
  .pipe(z.email("Please enter a valid email address."));

const sourceSchema = z
  .string()
  .regex(/^[a-z0-9-]{1,40}$/)
  .catch("landing");

export type ParsedSignup =
  | { kind: "ok"; email: string; source: string }
  | { kind: "bot" }
  | { kind: "invalid"; message: string };

/** Validates the waitlist form. A filled honeypot means a bot. */
export function parseSignup(form: { get(name: string): FormDataEntryValue | null }): ParsedSignup {
  const honeypot = form.get(HONEYPOT_FIELD);
  if (typeof honeypot === "string" && honeypot.trim() !== "") return { kind: "bot" };

  const email = emailSchema.safeParse(form.get("email") ?? "");
  if (!email.success) return { kind: "invalid", message: email.error.issues[0]?.message ?? "Please enter a valid email address." };

  return { kind: "ok", email: email.data, source: sourceSchema.parse(form.get("source") ?? "") };
}
