import { isValidSubdomain } from "./reserved";

/**
 * Normalizes a Host header value: trims, lowercases, strips the port and any
 * trailing dots. Returns null if nothing usable is left.
 */
export function normalizeHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let host = raw.trim().toLowerCase();
  if (host.startsWith("[")) {
    // IPv6 literal, e.g. [::1]:3000
    const end = host.indexOf("]");
    if (end === -1) return null;
    host = host.slice(0, end + 1);
  } else {
    host = host.replace(/:\d*$/, "");
  }
  host = host.replace(/\.+$/, "");
  if (!host || host.length > 253) return null;
  return host;
}

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** True if `host` is a syntactically valid ASCII hostname with at least two labels. */
export function isValidHostname(host: string): boolean {
  if (host.length > 253) return false;
  const labels = host.split(".");
  return labels.length >= 2 && labels.every((l) => LABEL.test(l));
}

export type HostConfig = { appHost: string; sitesRoot: string };

export type HostKind =
  | { kind: "app" }
  | { kind: "subdomain"; host: string; subdomain: string }
  | { kind: "custom"; host: string }
  | { kind: "invalid" };

/** Decides what a normalized host is. Does not touch the database. */
export function classifyHost(host: string | null, config: HostConfig): HostKind {
  if (!host) return { kind: "invalid" };
  const appHost = normalizeHost(config.appHost);
  const sitesRoot = normalizeHost(config.sitesRoot);
  if (host === appHost) return { kind: "app" };
  if (!sitesRoot) return { kind: "invalid" };

  if (host === sitesRoot) return { kind: "invalid" };
  const suffix = `.${sitesRoot}`;
  if (host.endsWith(suffix)) {
    const label = host.slice(0, -suffix.length);
    // One level only, well-formed and not reserved (www, app, ...).
    if (!label.includes(".") && isValidSubdomain(label)) {
      return { kind: "subdomain", host, subdomain: label };
    }
    return { kind: "invalid" };
  }

  if (isValidHostname(host)) return { kind: "custom", host };
  return { kind: "invalid" };
}

/** Paths that stay reachable on customer hosts instead of being rewritten to the site renderer. */
export const CUSTOMER_HOST_PASSTHROUGH = ["/api/public/forms", "/api/public/report"] as const;

export function isCustomerPassthrough(pathname: string): boolean {
  return CUSTOMER_HOST_PASSTHROUGH.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Internal prefix the proxy rewrites customer hosts to. */
export const SITES_PREFIX = "/sites";

export function siteRewritePath(host: string, pathname: string): string {
  const rest = pathname === "/" ? "" : pathname;
  return `${SITES_PREFIX}/${encodeURIComponent(host)}${rest}`;
}

/** Request header the proxy sets with the normalized customer host. */
export const SITE_HOST_HEADER = "x-site-host";
