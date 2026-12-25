import "server-only";
import { z } from "zod";
import { publicEnv } from "./public";

// An empty value (e.g. "VERCEL_TOKEN=") counts as unset.
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional());

// Variables for later milestones stay optional until that milestone.
const schema = z.object({
  // Milestone 1
  SUPABASE_SECRET_KEY: z.string().min(1),
  VERCEL_TOKEN: optional,
  VERCEL_TEAM_ID: optional,
  VERCEL_PROJECT_ID: optional,
  // Later milestones
  STRIPE_SECRET_KEY: optional,
  STRIPE_WEBHOOK_SECRET: optional,
  STRIPE_PRO_PRICE_ID: optional,
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
  ADMIN_USER_IDS: optional,
  CRON_SECRET: optional,
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

/** Validates all server variables. Throws with the names (never the values) of bad ones. */
export function serverEnv(): ServerEnv {
  if (!cached) {
    publicEnv();
    const result = schema.safeParse(process.env);
    if (!result.success) {
      const names = result.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Invalid or missing environment variables: ${names}`);
    }
    cached = result.data;
  }
  return cached;
}

/** Returns the named variables, or throws if any is missing. For features that need them. */
export function requireEnv<K extends keyof ServerEnv>(...keys: K[]): { [P in K]-?: NonNullable<ServerEnv[P]> } {
  const env = serverEnv();
  const missing = keys.filter((k) => !env[k]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  return Object.fromEntries(keys.map((k) => [k, env[k]])) as { [P in K]-?: NonNullable<ServerEnv[P]> };
}
