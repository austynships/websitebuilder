import { isIP } from "node:net";
import { domainToASCII } from "node:url";
import { isValidHostname, normalizeHost, type HostConfig } from "@/lib/hosts";

export type DomainCheck = { ok: true; hostname: string } | { ok: false; reason: string };

// Hosting-provider domains a customer can never connect.
const BLOCKED_SUFFIXES = ["localhost", "vercel.app", "vercel.sh", "vercel.dev", "now.sh"];

function isUnder(host: string, root: string): boolean {
  return host === root || host.endsWith(`.${root}`);
}

/** The registrable part of the app host, e.g. "platform.com" for "app.platform.com". */
export function platformRoot(appHost: string): string {
  const host = normalizeHost(appHost) ?? "";
  const labels = host.split(".");
  return labels.length > 2 ? labels.slice(1).join(".") : host;
}

/**
 * Turns user input into a normalized ASCII hostname (international names
 * become punycode), or explains why it can't be used. Does not check whether
 * the domain is already in use: that needs the database.
 */
export function normalizeCustomDomain(input: string, config: HostConfig): DomainCheck {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); // scheme
  value = value.split(/[/?#]/, 1)[0] ?? ""; // path, query, fragment
  if (value.includes("@")) return { ok: false, reason: "Enter a domain name, not an email address." };

  const host = normalizeHost(value);
  if (!host) return { ok: false, reason: "Enter a domain name, like example.com." };
  if (host.startsWith("[") || isIP(host)) {
    return { ok: false, reason: "IP addresses can't be used. Enter a domain name." };
  }

  const ascii = domainToASCII(host);
  if (!ascii || !isValidHostname(ascii)) {
    return { ok: false, reason: "That isn't a valid domain name." };
  }
  const tld = ascii.slice(ascii.lastIndexOf(".") + 1);
  if (/^\d+$/.test(tld)) return { ok: false, reason: "That isn't a valid domain name." };

  const sitesRoot = normalizeHost(config.sitesRoot) ?? "";
  const ownRoots = [sitesRoot, platformRoot(config.appHost)].filter(Boolean);
  if ([...ownRoots, ...BLOCKED_SUFFIXES].some((root) => isUnder(ascii, root))) {
    return { ok: false, reason: "That domain belongs to the platform and can't be connected." };
  }

  return { ok: true, hostname: ascii };
}
