import { describe, expect, it } from "vitest";
import { AA_NORMAL, contrastRatio } from "@/lib/dashboard/contrast";

describe("contrastRatio", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#ffffff")!).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio("#777777", "#ffffff")!).toBeLessThan(AA_NORMAL);
  });

  it("is symmetric and rejects bad input", () => {
    expect(contrastRatio("#1d4ed8", "#f8fafc")).toBeCloseTo(contrastRatio("#f8fafc", "#1d4ed8")!, 10);
    expect(contrastRatio("red", "#ffffff")).toBeNull();
    expect(contrastRatio("#fff", "#ffffff")).toBeNull();
  });
});
