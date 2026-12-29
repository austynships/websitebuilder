import { z } from "zod";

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
