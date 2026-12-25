/** Subdomains customers can never claim. Keep in sync with public.is_reserved_subdomain(). */
export const RESERVED_SUBDOMAINS: readonly string[] = [
  "www",
  "app",
  "api",
  "admin",
  "mail",
  "support",
  "help",
  "billing",
  "status",
  "login",
  "auth",
  "blog",
  "docs",
  "cdn",
  "assets",
  "static",
];

const SUBDOMAIN_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

/** True if `value` is a well-formed, unreserved customer subdomain label. */
export function isValidSubdomain(value: string): boolean {
  return SUBDOMAIN_PATTERN.test(value) && !RESERVED_SUBDOMAINS.includes(value);
}
