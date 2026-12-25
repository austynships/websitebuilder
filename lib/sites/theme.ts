import { z } from "zod";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

// Milestone 1 uses two colors. Fonts and corner radius arrive with the editor in Milestone 3.
export const themeSchema = z.object({
  primaryColor: hexColor.catch("#1d4ed8"),
  backgroundColor: hexColor.catch("#ffffff"),
});

export type Theme = z.infer<typeof themeSchema>;

/** Parses stored theme JSON, falling back to defaults for anything invalid. */
export function parseTheme(value: unknown): Theme {
  return themeSchema.parse(value && typeof value === "object" ? value : {});
}
