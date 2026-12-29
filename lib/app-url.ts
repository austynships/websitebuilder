/** True for local development hosts (localhost, *.localhost). */
export function isLocalHost(host: string): boolean {
  return /(^|\.)localhost(:\d+)?$/i.test(host);
}

/** Absolute URL on the app host, e.g. appUrl("/dashboard"). */
export function appUrl(path: string): string {
  const host = process.env.NEXT_PUBLIC_APP_HOST ?? "";
  return `${isLocalHost(host) ? "http" : "https"}://${host}${path}`;
}

/**
 * A safe post-login redirect: only same-origin paths like "/dashboard/sites/x".
 * Anything else (absolute URLs, "//evil.com", backslashes) falls back.
 */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || value.length > 500) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const url = new URL(value, "http://x.invalid");
    if (url.host !== "x.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
