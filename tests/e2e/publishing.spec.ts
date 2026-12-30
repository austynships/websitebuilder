import { expect, test, type Page } from "@playwright/test";
import { admin, createTestSite, field, logIn, openEditor, publicUrl, removeTestSite, selectBlock, waitForSaved, type TestSite } from "./helpers";

// Milestone 4 acceptance: drafts never show publicly, a publish appears on the
// next page load, and the public page doesn't include the editor bundle.

let site: TestSite;
test.beforeEach(async () => {
  site = await createTestSite();
});
test.afterEach(async () => {
  await removeTestSite(site);
});

async function publish(page: Page) {
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: /Your site is live/ })).toBeVisible({ timeout: 60_000 });
  await dialog.getByRole("button", { name: "Close" }).click();
}

async function visit(page: Page, path = "/") {
  const response = await page.goto(publicUrl(site, path));
  return response!.status();
}

test("drafts stay private until published, and a publish shows on the next load", async ({ page, context }) => {
  const visitor = await context.browser()!.newPage();
  expect(await visit(visitor)).toBe(404);

  await logIn(page, site);
  await openEditor(page, site);
  await selectBlock(page, "footer");
  await field(page, "Short description").fill("First published words");
  await waitForSaved(page);
  expect(await visit(visitor)).toBe(404); // saved, but not published

  await publish(page);
  expect(await visit(visitor)).toBe(200);
  await expect(visitor.locator("footer").last()).toContainText("First published words");
  await expect(visitor).toHaveTitle("Blue Wave Plumbing");

  // A saved draft edit doesn't leak...
  await field(page, "Short description").fill("Second, still a draft");
  await waitForSaved(page);
  await visitor.reload();
  await expect(visitor.locator("footer").last()).toContainText("First published words");
  await expect(visitor.locator("body")).not.toContainText("Second, still a draft");

  // ...until the next publish, which shows on the very next load.
  await publish(page);
  await visitor.reload();
  await expect(visitor.locator("footer").last()).toContainText("Second, still a draft");
  await visitor.close();
});

test("renames and deletes reach the live site only on publish; unpublish keeps the draft", async ({ page, context }) => {
  await logIn(page, site);
  await openEditor(page, site);
  await publish(page);

  const about = site.pages.find((p) => p.path === "/about")!;
  await admin.from("pages").update({ path: "/our-story" }).eq("id", about.id);
  const services = site.pages.find((p) => p.path === "/services")!;
  await page.getByRole("button", { name: "Pages", exact: true }).click();
  const row = page.getByRole("dialog", { name: "Pages" }).getByRole("listitem").filter({ hasText: "/services" });
  await row.getByRole("button", { name: "Delete" }).click();
  await row.getByRole("button", { name: "Yes, delete" }).click();
  await expect(row).toHaveCount(0);

  const visitor = await context.browser()!.newPage();
  expect(await visit(visitor, "/about")).toBe(200);
  expect(await visit(visitor, "/our-story")).toBe(404);
  expect(await visit(visitor, "/services")).toBe(200);

  await page.keyboard.press("Escape");
  await publish(page);
  expect(await visit(visitor, "/about")).toBe(404);
  expect(await visit(visitor, "/our-story")).toBe(200);
  expect(await visit(visitor, "/services")).toBe(404);
  expect((await admin.from("pages").select("id").eq("id", services.id).maybeSingle()).data).toBeNull();

  const sitemap = await visitor.goto(publicUrl(site, "/sitemap.xml"));
  const xml = await sitemap!.text();
  expect(xml).toContain(`${site.subdomain}.localhost:3000/our-story`);
  expect(xml).not.toContain("/services");

  // Unpublish from the dashboard: the site goes, the draft stays.
  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("button", { name: "Unpublish" }).click();
  await page.getByRole("button", { name: "Yes, unpublish" }).click();
  await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeVisible();
  expect(await visit(visitor)).toBe(404);
  expect((await admin.from("pages").select("id").eq("site_id", site.siteId)).data).toHaveLength(3);
  await visitor.close();
});

test("refuses to publish unsafe content and says where it is", async ({ page }) => {
  const home = site.pages.find((p) => p.path === "/")!;
  const { data } = await admin.from("pages").select("draft_data").eq("id", home.id).single();
  const draft = data!.draft_data as { content: { type: string; props: Record<string, unknown> }[] };
  draft.content.find((b) => b.type === "Hero")!.props.primaryHref = "javascript:alert(1)";
  await admin.from("pages").update({ draft_data: draft }).eq("id", home.id);

  await logIn(page, site);
  await openEditor(page, site);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Not published" })).toBeVisible({ timeout: 60_000 });
  await expect(dialog).toContainText("Home page (/) › Hero: Main button link isn't a valid link");
  expect((await admin.from("sites").select("published_at").eq("id", site.siteId).single()).data!.published_at).toBeNull();
});

test("the public page loads no editor code", async ({ page, context }) => {
  await logIn(page, site);
  await openEditor(page, site);
  await publish(page);

  const visitor = await context.browser()!.newPage();
  const scripts: string[] = [];
  visitor.on("response", async (r) => {
    if (r.url().endsWith(".js")) scripts.push(await r.text().catch(() => ""));
  });
  expect(await visit(visitor)).toBe(200);
  await visitor.waitForLoadState("networkidle");
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter((s) => /puck/i.test(s))).toEqual([]);
  await visitor.close();
});
