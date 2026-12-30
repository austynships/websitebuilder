import { randomBytes, randomUUID } from "node:crypto";
import { deflateSync } from "node:zlib";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { TEMPLATES } from "@/templates";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) throw new Error("E2E tests only run against local Supabase.");

export const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

export type TestSite = { userId: string; email: string; password: string; siteId: string; subdomain: string; pages: { id: string; path: string }[] };

/** A fresh user with a site made from the Local Service Business template. */
export async function createTestSite(): Promise<TestSite> {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = `E2e-${randomBytes(12).toString("base64url")}`;
  const { data: u, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const template = TEMPLATES["local-service"];
  const subdomain = `e2e-${randomBytes(4).toString("hex")}`;
  const { data: siteId, error: siteError } = await admin.rpc("create_site", {
    p_owner: u.user.id,
    p_name: "Blue Wave Plumbing",
    p_subdomain: subdomain,
    p_max_sites: 1,
    p_theme: template.theme,
    p_pages: template.pages({ businessName: "Blue Wave Plumbing" }),
  });
  if (siteError) throw siteError;
  const { data: pages } = await admin.from("pages").select("id, path").eq("site_id", siteId).order("sort_order");
  return { userId: u.user.id, email, password, siteId, subdomain, pages: pages ?? [] };
}

export async function removeTestSite(site: TestSite) {
  const { data: files } = await admin.storage.from("site-images").list(site.siteId);
  if (files?.length) await admin.storage.from("site-images").remove(files.map((f) => `${site.siteId}/${f.name}`));
  await admin.auth.admin.deleteUser(site.userId);
}

export async function logIn(page: Page, site: TestSite) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(site.email);
  await page.getByLabel("Password").fill(site.password);
  await page.getByRole("button", { name: /log in/i }).click();
  await page.waitForURL(/\/dashboard/);
}

export async function draftOf(pageId: string) {
  const { data } = await admin.from("pages").select("draft_data, draft_version").eq("id", pageId).single();
  return data as { draft_data: { content: { type: string; props: Record<string, unknown> }[] }; draft_version: number };
}

/** Clicks a block in the editor preview, the way a person selects it. */
export async function selectBlock(page: Page, selector: string) {
  // Last match: testimonial cards use <footer> too; the site footer comes last.
  const target = page.frameLocator("iframe").locator(selector).last();
  await expect(target).toBeVisible();
  await target.click({ position: { x: 8, y: 8 } });
}

/** A field in Puck's side panel, by its label. */
export function field(page: Page, label: string) {
  return page.getByRole("textbox", { name: label, exact: true }).filter({ visible: true }).first();
}

export async function openEditor(page: Page, site: TestSite, pageId?: string) {
  await page.goto(`/editor/${site.siteId}${pageId ? `?page=${pageId}` : ""}`);
  await expect(page.frameLocator("iframe").locator("footer").last()).toBeVisible({ timeout: 90_000 });
}

/** A PNG of the given size, made without any image library. */
export function makePng(width: number, height: number): Buffer {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 3 + 1);
    for (let x = 0; x < width; x++) raw.set([(x * 255) / width, (y * 255) / height, 160], row + 1 + x * 3);
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Width and height of a WebP or JPEG file. */
export function imageSize(buf: Buffer): { type: string; width: number; height: number } {
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const kind = buf.toString("ascii", 12, 16);
    if (kind === "VP8X") return { type: "webp", width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
    if (kind === "VP8L") {
      const b = buf.readUInt32LE(21);
      return { type: "webp", width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
    return { type: "webp", width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  for (let i = 2; i < buf.length; ) {
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return { type: "jpeg", width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return { type: "unknown", width: 0, height: 0 };
}

export async function waitForSaved(page: Page) {
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible({ timeout: 60_000 });
}

/** The site's public address on the local sites root (*.localhost). */
export function publicUrl(site: TestSite, path = "/") {
  return `http://${site.subdomain}.localhost:3000${path}`;
}
