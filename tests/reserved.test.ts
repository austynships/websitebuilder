import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RESERVED_SUBDOMAINS, isValidSubdomain } from "@/lib/reserved";

describe("reserved subdomains", () => {
  it("match the list in the database migration", () => {
    const sql = readFileSync("supabase/migrations/20261225000000_sites_and_domains.sql", "utf8");
    const body = sql.match(/array\[([\s\S]*?)\]/)?.[1] ?? "";
    const fromSql = [...body.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect([...fromSql].sort()).toEqual([...RESERVED_SUBDOMAINS].sort());
  });

  it("validates subdomain shape", () => {
    expect(isValidSubdomain("joes-plumbing")).toBe(true);
    expect(isValidSubdomain("abc")).toBe(true);
    expect(isValidSubdomain("a".repeat(40))).toBe(true);
    for (const bad of ["ab", "a".repeat(41), "-abc", "abc-", "ABC", "a_b", "www", "admin"]) {
      expect(isValidSubdomain(bad)).toBe(false);
    }
  });
});
