import type { CSSProperties, ReactNode } from "react";
import { getImageUrl } from "@/lib/images/url";
import { safeHref } from "@/lib/sites/links";

// Server-safe building blocks (no hooks), shared by every site block.

export function Section({ children, tint = false, id, label }: { children: ReactNode; tint?: boolean; id?: string; label?: string }) {
  return (
    <section id={id} aria-label={label} className={`px-5 py-16 sm:px-8 md:py-24 ${tint ? "site-tint" : ""}`}>
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </section>
  );
}

export function SectionHeading({ heading, intro, center = false }: { heading: string; intro?: string; center?: boolean }) {
  if (!heading && !intro) return null;
  return (
    <div className={`mb-10 max-w-2xl md:mb-14 ${center ? "mx-auto text-center" : ""}`}>
      {heading && <h2 className="text-3xl font-bold sm:text-4xl">{heading}</h2>}
      {intro && <p className="site-muted mt-4 text-lg">{intro}</p>}
    </div>
  );
}

/** A link styled as a button. Renders nothing if the label is empty or the link isn't allowed. */
export function ButtonLink({ label, href, variant = "primary" }: { label: string; href: string; variant?: "primary" | "outline" }) {
  const safe = safeHref(href);
  if (!label.trim() || !safe) return null;
  return (
    <a href={safe} className={`site-btn site-btn-${variant}`}>
      {label}
    </a>
  );
}

/** A plain text link, or plain text if the URL isn't allowed. */
export function TextLink({ label, href, className = "" }: { label: string; href: string; className?: string }) {
  const safe = safeHref(href);
  if (!label.trim()) return null;
  return safe ? (
    <a href={safe} className={className}>
      {label}
    </a>
  ) : (
    <span className={className}>{label}</span>
  );
}

/** An uploaded image, or a patterned placeholder while editing. */
export function SiteImage({
  path,
  alt,
  className = "",
  style,
  editing,
  placeholder = "Add a photo",
  eager = false,
  sizes = "100vw",
}: {
  path: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  editing: boolean;
  placeholder?: string;
  eager?: boolean;
  sizes?: string;
}) {
  const src = getImageUrl(path);
  if (src) {
    return (
      // Images are already resized to ≤1600px WebP on upload; next/image would add a second hop.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} sizes={sizes} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined} className={`object-cover ${className}`} style={style} />
    );
  }
  if (!editing) return null;
  return (
    <div className={`site-placeholder flex items-center justify-center text-sm font-semibold site-muted ${className}`} style={style}>
      {placeholder}
    </div>
  );
}

export const ICONS = {
  wrench: "M21.75 6.75a4.5 4.5 0 0 1-4.884 4.484c-1.076-.091-2.264.071-2.95.904l-7.152 8.684a2.548 2.548 0 1 1-3.586-3.586l8.684-7.152c.833-.686.995-1.874.904-2.95a4.5 4.5 0 0 1 6.336-4.486l-3.276 3.276a3.004 3.004 0 0 0 2.25 2.25l3.276-3.276c.256.565.398 1.192.398 1.852Z",
  bolt: "m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z",
  home: "m2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75",
  leaf: "M12 21c-4.5-2.25-7.5-6-7.5-10.5C4.5 6 8.25 3 12 3s7.5 3 7.5 7.5C19.5 15 16.5 18.75 12 21Zm0 0V9",
  sparkle: "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z",
  shield: "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
  clock: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  star: "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z",
  phone: "M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z",
  mail: "M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75",
  pin: "M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm4.5 0c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z",
  check: "m4.5 12.75 6 6 9-13.5",
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICONS[name] ?? ICONS.star} />
    </svg>
  );
}

/** Coerces possibly-missing props from stored data. */
export const s = (v: unknown) => (typeof v === "string" ? v : "");
export const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
