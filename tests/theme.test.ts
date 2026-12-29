import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/dashboard/contrast";
import { DEFAULT_THEME, parseTheme, themeVars } from "@/lib/sites/theme";

describe("themeVars", () => {
  it("picks readable text on light and dark backgrounds", () => {
    const light = themeVars({ ...DEFAULT_THEME, backgroundColor: "#ffffff" });
    const dark = themeVars({ ...DEFAULT_THEME, backgroundColor: "#0b1220" });
    expect(contrastRatio(light["--site-text"], "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dark["--site-text"], "#0b1220")).toBeGreaterThanOrEqual(4.5);
  });

  it("picks readable button text on any primary colour", () => {
    for (const primary of ["#1d4ed8", "#facc15", "#16a34a", "#f97316", "#000000", "#ffffff"]) {
      const v = themeVars({ ...DEFAULT_THEME, primaryColor: primary });
      expect(contrastRatio(v["--site-on-primary"], primary)).toBeGreaterThanOrEqual(3);
    }
  });

  it("maps radius names to pixels", () => {
    expect(themeVars({ ...DEFAULT_THEME, radius: "none" })["--site-radius"]).toBe("0px");
    expect(themeVars({ ...DEFAULT_THEME, radius: "large" })["--site-radius-lg"]).toBe("24px");
  });

  it("falls back to defaults for a damaged theme", () => {
    expect(parseTheme({ primaryColor: "red;}", fontPair: "Comic" })).toEqual(parseTheme({}));
  });
});
