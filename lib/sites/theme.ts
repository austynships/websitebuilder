import { z } from "zod";
import { contrastRatio, luminance } from "@/lib/dashboard/contrast";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const FONT_PAIRS = ["Modern", "Classic", "Friendly", "Bold", "Elegant"] as const;
export const RADII = ["none", "small", "large"] as const;

export const DEFAULT_THEME = {
  primaryColor: "#1d4ed8",
  backgroundColor: "#ffffff",
  fontPair: "Modern",
  radius: "small",
} as const;

/** Lenient: stored JSON falls back to defaults field by field. */
export const themeSchema = z.object({
  primaryColor: hexColor.catch(DEFAULT_THEME.primaryColor),
  backgroundColor: hexColor.catch(DEFAULT_THEME.backgroundColor),
  fontPair: z.enum(FONT_PAIRS).catch(DEFAULT_THEME.fontPair),
  radius: z.enum(RADII).catch(DEFAULT_THEME.radius),
});

/** Strict: what a user may save. */
export const themeInputSchema = z.object({
  primaryColor: hexColor,
  backgroundColor: hexColor,
  fontPair: z.enum(FONT_PAIRS),
  radius: z.enum(RADII),
});

export type Theme = z.infer<typeof themeSchema>;

/** Parses stored theme JSON, falling back to defaults for anything invalid. */
export function parseTheme(value: unknown): Theme {
  return themeSchema.parse(value && typeof value === "object" ? value : {});
}

// ---------------------------------------------------------------------------
// CSS variables for rendering a site with its theme.


const DARK = "#0f172a";
const LIGHT = "#ffffff";

/** The more readable of dark or white text on a colour. */
function readableOn(color: string): string {
  return (contrastRatio(DARK, color) ?? 0) >= (contrastRatio(LIGHT, color) ?? 0) ? DARK : LIGHT;
}

const RADIUS_PX: Record<Theme["radius"], [number, number]> = { none: [0, 0], small: [6, 10], large: [14, 24] };

export function themeVars(theme: Theme): Record<string, string> {
  const text = readableOn(theme.backgroundColor);
  const darkBg = (luminance(theme.backgroundColor) ?? 1) < 0.18;
  const [radius, radiusLg] = RADIUS_PX[theme.radius];
  return {
    "--site-primary": theme.primaryColor,
    "--site-on-primary": readableOn(theme.primaryColor),
    "--site-bg": theme.backgroundColor,
    "--site-text": text,
    "--site-muted": darkBg ? "rgba(255,255,255,.72)" : "rgba(15,23,42,.68)",
    "--site-surface": darkBg ? "rgba(255,255,255,.06)" : "#ffffff",
    "--site-border": darkBg ? "rgba(255,255,255,.14)" : "rgba(15,23,42,.1)",
    "--site-tint": `color-mix(in srgb, ${theme.primaryColor} 9%, ${theme.backgroundColor})`,
    "--site-radius": `${radius}px`,
    "--site-radius-lg": `${radiusLg}px`,
  };
}
