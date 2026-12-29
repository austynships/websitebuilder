import { z } from "zod";

export type AuthState = {
  status: "idle" | "error" | "sent" | "unconfirmed";
  message: string;
  /** Echoed back so fields keep their value after an error. */
  email?: string;
};

export const initialAuthState: AuthState = { status: "idle", message: "" };

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email("Please enter a valid email address."));

// Supabase (bcrypt) ignores bytes past 72.
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");
