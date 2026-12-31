"use server";

import { redirect } from "next/navigation";
import { appUrl, safeNextPath } from "@/lib/app-url";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, passwordSchema, type AuthState } from "./schema";

const TOO_MANY: AuthState = { status: "error", message: "Too many attempts. Please wait a few minutes and try again." };
const OOPS = "Something went wrong on our end. Please try again.";

function field(form: FormData, name: string) {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
}

/** Null when every limit allows the request; otherwise the error to show. Fails closed. */
async function limited(...checks: [key: string, limit: number, windowSeconds: number][]): Promise<AuthState | null> {
  try {
    for (const [key, limit, windowSeconds] of checks) {
      if (!(await rateLimit(key, limit, windowSeconds))) return TOO_MANY;
    }
    return null;
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return { status: "error", message: OOPS };
  }
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const typed = field(form, "email").slice(0, 254);
  const email = emailSchema.safeParse(typed);
  if (!email.success) return { status: "error", message: email.error.issues[0].message, email: typed };
  const password = passwordSchema.safeParse(field(form, "password"));
  if (!password.success) return { status: "error", message: password.error.issues[0].message, email: typed };

  const ip = await clientIpHash();
  const blocked = await limited([`signup:ip:${ip}`, 5, 3600]);
  if (blocked) return { ...blocked, email: typed };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: email.data,
    password: password.data,
    options: { emailRedirectTo: appUrl("/dashboard") },
  });
  if (error) {
    if (error.code === "weak_password") return { status: "error", message: "Please choose a stronger password.", email: typed };
    if (error.code === "over_email_send_rate_limit") return { ...TOO_MANY, email: typed };
    console.error("Sign-up failed:", error.code ?? error.message);
    return { status: "error", message: OOPS, email: typed };
  }
  // Same answer whether or not the email already has an account.
  return { status: "sent", message: "Check your inbox", email: email.data };
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const typed = field(form, "email").slice(0, 254);
  const email = emailSchema.safeParse(typed);
  const password = field(form, "password");
  if (!email.success || !password) return { status: "error", message: "Enter your email and password.", email: typed };

  const ip = await clientIpHash();
  const blocked = await limited([`login:ip:${ip}`, 20, 600], [`login:email:${email.data}`, 10, 600]);
  if (blocked) return { ...blocked, email: typed };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.data, password: password.slice(0, 72) });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { status: "unconfirmed", message: "Please confirm your email first. Check your inbox for the link.", email: email.data };
    }
    if (error.code === "invalid_credentials") return { status: "error", message: "Email or password is incorrect.", email: typed };
    console.error("Sign-in failed:", error.code ?? error.message);
    return { status: "error", message: OOPS, email: typed };
  }
  redirect(safeNextPath(form.get("next")));
}

export async function resendConfirmation(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(field(form, "email"));
  if (!email.success) return { status: "error", message: "Please enter a valid email address." };
  const ip = await clientIpHash();
  const blocked = await limited([`resend:ip:${ip}`, 5, 3600], [`resend:email:${email.data}`, 3, 3600]);
  if (blocked) return { ...blocked, email: email.data };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email: email.data, options: { emailRedirectTo: appUrl("/dashboard") } });
  if (error && error.code !== "over_email_send_rate_limit") console.error("Resend failed:", error.code ?? error.message);
  return { status: "sent", message: "If that account is waiting for confirmation, we've sent a new link.", email: email.data };
}

export async function requestPasswordReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  const typed = field(form, "email").slice(0, 254);
  const email = emailSchema.safeParse(typed);
  if (!email.success) return { status: "error", message: email.error.issues[0].message, email: typed };
  const ip = await clientIpHash();
  const blocked = await limited([`reset:ip:${ip}`, 5, 3600], [`reset:email:${email.data}`, 3, 3600]);
  if (blocked) return { ...blocked, email: typed };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data);
  if (error && error.code !== "over_email_send_rate_limit") console.error("Reset request failed:", error.code ?? error.message);
  // Never reveal whether the account exists.
  return { status: "sent", message: "If there's an account for that email, we've sent a reset link.", email: email.data };
}

export async function updatePassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const password = passwordSchema.safeParse(field(form, "password"));
  if (!password.success) return { status: "error", message: password.error.issues[0].message };
  if (field(form, "confirm") !== password.data) return { status: "error", message: "The passwords don't match." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return { status: "error", message: "Your reset link has expired. Please request a new one." };
  }
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) {
    if (error.code === "same_password") return { status: "error", message: "Choose a password you haven't used here before." };
    if (error.code === "weak_password") return { status: "error", message: "Please choose a stronger password." };
    console.error("Password update failed:", error.code ?? error.message);
    return { status: "error", message: OOPS };
  }
  redirect("/dashboard");
}

export type ChangePasswordState = { status: "idle" | "error" | "saved"; message: string };

/** A signed-in owner changes their password from the Account page. */
export async function changePassword(_prev: ChangePasswordState, form: FormData): Promise<ChangePasswordState> {
  const current = field(form, "current");
  const next = passwordSchema.safeParse(field(form, "password"));
  if (!current) return { status: "error", message: "Enter your current password." };
  if (!next.success) return { status: "error", message: next.error.issues[0].message };
  if (field(form, "confirm") !== next.data) return { status: "error", message: "The new passwords don't match." };
  if (next.data === current) return { status: "error", message: "Choose a new password that's different from your current one." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) return { status: "error", message: "Your session has ended. Please log in again." };

  const blocked = await limited([`password-change:user:${user.id}`, 10, 3600]);
  if (blocked) return { status: "error", message: blocked.message };

  // Check the current password, so an unattended signed-in browser can't change it.
  const { error: checkError } = await supabase.auth.signInWithPassword({ email: user.email, password: current.slice(0, 72) });
  if (checkError) {
    if (checkError.code === "invalid_credentials") return { status: "error", message: "Your current password is incorrect." };
    console.error("Password check failed:", checkError.code ?? checkError.message);
    return { status: "error", message: OOPS };
  }

  const { error } = await supabase.auth.updateUser({ password: next.data });
  if (error) {
    if (error.code === "same_password") return { status: "error", message: "Choose a new password that's different from your current one." };
    if (error.code === "weak_password") return { status: "error", message: "Please choose a stronger password." };
    console.error("Password change failed:", error.code ?? error.message);
    return { status: "error", message: OOPS };
  }
  return { status: "saved", message: "Your password has been changed." };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
