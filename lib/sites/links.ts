// Link safety for user-entered URLs (PRD 8.3): only http(s), mailto, tel
// and relative links. Anything else (javascript:, data:, vbscript: …) is dropped.

const ALLOWED = new Set(["http:", "https:", "mailto:", "tel:"]);

/** A safe href, or undefined if the link isn't allowed. */
export function safeHref(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  // Browsers ignore control characters and whitespace inside schemes ("java\tscript:").
  const href = value.trim();
  if (!href || /[\u0000-\u001f\u007f]/.test(href)) return undefined;
  if (href.startsWith("//")) return safeHref(`https:${href}`);
  if (href.startsWith("/")) return href.includes("\\") ? undefined : href;
  if (href.startsWith("#") || href.startsWith("?")) return href;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(href);
  if (!scheme) {
    if (href.includes("\\") || /\s/.test(href)) return undefined;
    // A bare domain ("example.com/page") means an outside link; anything else is a relative path.
    return /^[\w-]+(\.[\w-]+)+(\/|$)/.test(href) ? `https://${href}` : href;
  }
  try {
    const url = new URL(href);
    return ALLOWED.has(url.protocol) ? href : undefined;
  } catch {
    return undefined;
  }
}

/** Turns a phone number into a tel: link. */
export function telHref(phone: string): string | undefined {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits.length >= 5 ? `tel:${digits}` : undefined;
}
