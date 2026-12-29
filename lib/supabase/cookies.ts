import type { CookieOptionsWithName } from "@supabase/ssr";
import { isLocalHost } from "@/lib/app-url";

/**
 * Auth cookie settings (PRD 9): host-only (no Domain attribute), HttpOnly,
 * SameSite=Lax, and Secure in production. In production the name carries the
 * __Host- prefix, so browsers refuse it unless it's Secure, Path=/ and has no
 * Domain. That stops customer sites on *.clickrockets.com from setting or
 * reading app cookies. We never use the browser Supabase client, so HttpOnly
 * is safe.
 */
export function authCookieOptions(): CookieOptionsWithName {
  const local = isLocalHost(process.env.NEXT_PUBLIC_APP_HOST ?? "");
  return {
    name: local ? "cr-auth" : "__Host-cr-auth",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: !local,
  };
}
