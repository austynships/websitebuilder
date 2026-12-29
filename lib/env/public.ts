import { z } from "zod";

// NEXT_PUBLIC_* values are inlined at build time, so each one must be read
// with its full literal name (no dynamic process.env access).
const schema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Site Builder"),
  // Hostname of the app (dashboard, login, marketing). A port is allowed locally.
  NEXT_PUBLIC_APP_HOST: z.string().min(1),
  // Root domain for free customer subdomains, e.g. "sites.com" or "localhost".
  NEXT_PUBLIC_SITES_ROOT: z.string().min(1),
  // Optional root domain for the landing page, e.g. "clickrockets.com".
  NEXT_PUBLIC_MARKETING_HOST: z.string().min(1).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

export type PublicEnv = z.infer<typeof schema>;

let cached: PublicEnv | undefined;

export function publicEnv(): PublicEnv {
  cached ??= schema.parse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || undefined,
    NEXT_PUBLIC_APP_HOST: process.env.NEXT_PUBLIC_APP_HOST,
    NEXT_PUBLIC_SITES_ROOT: process.env.NEXT_PUBLIC_SITES_ROOT,
    NEXT_PUBLIC_MARKETING_HOST: process.env.NEXT_PUBLIC_MARKETING_HOST || undefined,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return cached;
}
