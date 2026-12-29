import { expect, test } from "@playwright/test";
import { IMAGE_BUCKET } from "@/lib/images/url";
import {
  admin,
  createTestSite,
  draftOf,
  field,
  imageSize,
  logIn,
  makePng,
  openEditor,
  removeTestSite,
  selectBlock,
  waitForSaved,
  type TestSite,
} from "./helpers";

// Milestone 3 acceptance: a user can edit every template page, upload an image,
// reload without losing work, and is warned when one page is open in two tabs.

let site: TestSite;
test.beforeEach(async () => {
  site = await createTestSite();
});
test.afterEach(async () => {
  await removeTestSite(site);
});

const footerTagline = (content: { type: string; props: Record<string, unknown> }[]) =>
  content.find((b) => b.type === "Footer")?.props.tagline;

test("edits every template page and keeps the work after a reload", async ({ page }) => {
  await logIn(page, site);
  expect(site.pages.map((p) => p.path)).toEqual(["/", "/services", "/about", "/contact"]);

  for (const p of site.pages) {
    await openEditor(page, site, p.id);
    await selectBlock(page, "footer");
    await field(page, "Short description").fill(`Edited footer on ${p.path}`);
    await expect(page.getByRole("status").filter({ hasText: /Unsaved changes|Saving/ })).toBeVisible();
    await waitForSaved(page);
    expect(footerTagline((await draftOf(p.id)).draft_data.content)).toBe(`Edited footer on ${p.path}`);
  }

  for (const p of site.pages) {
    await openEditor(page, site, p.id);
    await expect(page.frameLocator("iframe").locator("footer").last()).toContainText(`Edited footer on ${p.path}`);
  }
});

test("uploads an image, resized to WebP, and rejects SVG", async ({ page }) => {
  await logIn(page, site);
  await openEditor(page, site);
  await selectBlock(page, "h1");

  // The visible "Upload image" button is a label for a hidden file input.
  const input = page.locator("label.cr-btn", { hasText: "Upload image" }).filter({ visible: true }).first();
  await input.setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
  await expect(page.getByRole("alert").filter({ hasText: "SVG files aren't supported" })).toBeVisible();

  await input.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: makePng(2400, 1600) });
  await expect(page.frameLocator("iframe").locator('img[src*="/site-images/"]').first()).toBeVisible();
  await waitForSaved(page);

  const hero = (await draftOf(site.pages[0].id)).draft_data.content.find((b) => b.type === "Hero");
  const path = String(hero?.props.image);
  expect(path).toMatch(new RegExp(`^${site.siteId}/[0-9a-f-]{36}\\.(webp|jpg)$`));

  const { data: file } = await admin.storage.from(IMAGE_BUCKET).download(path);
  const size = imageSize(Buffer.from(await file!.arrayBuffer()));
  expect(size.type).toBe("webp");
  expect(size.width).toBe(1600);
  expect(size.height).toBe(1067);

  await page.reload();
  await expect(page.frameLocator("iframe").locator(`img[src*="${path}"]`)).toBeVisible({ timeout: 90_000 });
});

test("warns when the same page is open in two tabs and never overwrites newer work", async ({ context }) => {
  const first = await context.newPage();
  await logIn(first, site);
  await openEditor(first, site);
  const second = await context.newPage();
  await openEditor(second, site);

  for (const tab of [first, second]) {
    await expect(tab.getByRole("alert").filter({ hasText: "This page is also open in another tab." })).toBeVisible();
  }

  // The second tab saves; the first stops saving at once.
  await selectBlock(second, "footer");
  await field(second, "Short description").fill("Saved from the second tab");
  await waitForSaved(second);
  await expect(first.getByRole("alert").filter({ hasText: "This page was just saved in another tab." })).toBeVisible();
  await expect(first.getByRole("button", { name: "Reload" })).toBeVisible();

  // A save based on an old version (say, another computer) is refused by the server.
  await second.close();
  const home = site.pages[0].id;
  const before = await draftOf(home);
  await admin.from("pages").update({ draft_version: before.draft_version + 1 }).eq("id", home);

  const third = await context.newPage();
  await openEditor(third, site);
  await admin.from("pages").update({ draft_version: before.draft_version + 2 }).eq("id", home);
  await selectBlock(third, "footer");
  await field(third, "Short description").fill("Stale edit");
  await expect(third.getByRole("alert").filter({ hasText: "This page was changed in another tab or window." })).toBeVisible();
  expect(footerTagline((await draftOf(home)).draft_data.content)).toBe("Saved from the second tab");
});

test("adds, renames and deletes pages; the home page can't be deleted", async ({ page }) => {
  await logIn(page, site);
  await openEditor(page, site);
  await page.getByRole("button", { name: "Pages", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Pages" });

  const homeRow = dialog.getByRole("listitem").filter({ hasText: "Home" }).first();
  await expect(homeRow.getByRole("button", { name: "Delete" })).toHaveCount(0);

  await dialog.getByLabel("Page name").fill("Pricing");
  await expect(dialog.getByLabel("Address")).toHaveValue("/pricing");
  await dialog.getByRole("button", { name: "Add page" }).click();
  await page.waitForURL(/\?page=/);
  await expect(page.frameLocator("iframe").locator("header")).toBeVisible({ timeout: 90_000 });

  await page.getByRole("button", { name: "Pages", exact: true }).click();
  const row = dialog.getByRole("listitem").filter({ hasText: "/pricing" });
  await row.getByRole("button", { name: "Rename" }).click();
  const form = dialog.locator("form.cr-page-form"); // the row's text turns into inputs
  await form.getByLabel("Page name").fill("Prices");
  await form.getByLabel("Address").fill("/prices");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("listitem").filter({ hasText: "/prices" })).toContainText("Prices");

  const { data: renamed } = await admin.from("pages").select("id, title").eq("site_id", site.siteId).eq("path", "/prices").single();
  expect(renamed?.title).toBe("Prices");

  const pricesRow = dialog.getByRole("listitem").filter({ hasText: "/prices" });
  await pricesRow.getByRole("button", { name: "Delete" }).click();
  await pricesRow.getByRole("button", { name: "Yes, delete" }).click();
  await page.waitForURL((url) => !url.search.includes(renamed!.id));
  const { count } = await admin.from("pages").select("id", { count: "exact", head: true }).eq("site_id", site.siteId);
  expect(count).toBe(4);
});

test("previews the saved draft, keeps links inside the preview, and is owner-only", async ({ page, browser }) => {
  await logIn(page, site);
  await openEditor(page, site);
  await selectBlock(page, "footer");
  await field(page, "Short description").fill("Preview me");

  const [tab] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "Preview", exact: true }).click()]);
  await tab.waitForURL(new RegExp(`/preview/${site.siteId}$`));
  await expect(tab.locator("footer").last()).toContainText("Preview me");
  await expect(tab.locator("h1").first()).toContainText("Blue Wave Plumbing");
  await expect(tab.locator("form button[type=submit]").first()).toBeDisabled();

  await tab.locator("footer").last().getByRole("link", { name: "Services" }).click();
  await tab.waitForURL(new RegExp(`/preview/${site.siteId}/services$`));
  await expect(tab.getByLabel("Page")).toHaveValue("/services");

  // Signed out (or someone else) can't see it.
  const stranger = await browser.newPage();
  await stranger.goto(`/preview/${site.siteId}`);
  await expect(stranger).toHaveURL(/\/login/);
  await stranger.close();
});
