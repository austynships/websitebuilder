"use server";

import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseSignup, type WaitlistState } from "./schema";

const SUCCESS: WaitlistState = {
  status: "success",
  message: "You're on the list! We'll email you when ClickRockets is ready for liftoff.",
};

// Public, unauthenticated action. Next.js rejects cross-origin calls to
// Server Actions; everything else is checked here.
export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const parsed = parseSignup(formData);
  // Bots get the same answer as people, so the honeypot isn't revealed.
  if (parsed.kind === "bot") return SUCCESS;
  const typed = String(formData.get("email") ?? "").slice(0, 254);
  if (parsed.kind === "invalid") return { status: "error", message: parsed.message, email: typed };

  try {
    const ip = await clientIpHash();
    const allowed =
      (await rateLimit(`waitlist:ip:${ip}`, 5, 600)) && (await rateLimit("waitlist:all", 500, 600));
    if (!allowed) {
      return { status: "error", message: "Too many attempts. Please wait a few minutes and try again.", email: typed };
    }

    const { error } = await supabaseAdmin()
      .from("waitlist_signups")
      .upsert({ email: parsed.email, source: parsed.source }, { onConflict: "email", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } catch (err) {
    console.error("Waitlist signup failed:", err instanceof Error ? err.message : err);
    return { status: "error", message: "Something went wrong on our end. Please try again.", email: typed };
  }

  // Same message for new and existing emails, so the list can't be probed.
  return SUCCESS;
}
