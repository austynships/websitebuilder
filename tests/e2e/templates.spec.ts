import { expect, test } from "@playwright/test";
import { admin, createTestSite, logIn, removeTestSite, type TestSite } from "./helpers";

// The template library: browse, preview and start a site from a template.

let user: TestSite;

test.beforeAll(async () => {
  user = await createTestSite();
  // Start with no sites, so the Free plan can create one.
  await admin.from("sites").delete().eq("id", user.siteId);
});

test.afterAll(async () => {
  await removeTestSite(user);
});

test("filters templates, previews one, and creates a site from it", async ({ page }) => {
  await logIn(page, user);
  await page.getByRole("button", { name: "New site", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Choose a template" })).toBeVisible();
  await expect(dialog.getByRole("radio")).toHaveCount(8);

  await dialog.getByRole("button", { name: "Food & hospitality" }).click();
  await expect(dialog.getByRole("radio")).toHaveCount(2);
  await expect(dialog.getByRole("button", { name: /Use Restaurant/ })).toBeVisible();
  await page.screenshot({ path: "test-results/templates-picker.png" });

  // The preview opens the full sample site in a new tab, with working page links.
  const [preview] = await Promise.all([page.waitForEvent("popup"), dialog.getByRole("link", { name: /Preview Restaurant/ }).click()]);
  await expect(preview).toHaveURL(/\/preview\/template\/restaurant$/);
  await expect(preview.getByRole("heading", { level: 1 })).toContainText("Honest food");
  await preview.getByLabel("Page").selectOption("/menu");
  await expect(preview).toHaveURL(/\/preview\/template\/restaurant\/menu$/);
  await preview.screenshot({ path: "test-results/templates-preview.png" });
  await preview.close();

  await dialog.locator("label", { hasText: "For restaurants" }).click();
  await expect(dialog.getByRole("radio", { name: /Restaurant/ })).toBeChecked();
  await dialog.getByRole("button", { name: /Use Restaurant/ }).click();
  await expect(dialog.getByRole("heading", { name: "Name your site" })).toBeVisible();
  await expect(dialog.locator("span", { hasText: /^Restaurant$/ })).toBeVisible();

  const subdomain = `e2e-tpl-${Date.now().toString(36)}`;
  await dialog.getByLabel("Business name").fill("Olive & Fig");
  await dialog.getByLabel("Free address").fill(subdomain);
  await expect(dialog.getByText(`${subdomain}.`)).toBeVisible();
  await dialog.getByRole("button", { name: "Create site" }).click();
  await page.waitForURL(/\/dashboard\/sites\//);

  const { data: site } = await admin.from("sites").select("id, draft_theme").eq("subdomain", subdomain).single();
  expect(site?.draft_theme).toMatchObject({ fontPair: "Classic", primaryColor: "#9f1239" });
  const { data: pages } = await admin.from("pages").select("path, title").eq("site_id", site!.id).order("sort_order");
  expect(pages?.map((p) => p.path)).toEqual(["/", "/menu", "/about", "/visit"]);
});

test("'Use this template' from a preview opens the dialog with it chosen", async ({ page }) => {
  await admin.from("sites").delete().eq("owner_id", user.userId);
  await logIn(page, user);
  await page.goto("/preview/template/clinic");
  await page.getByRole("link", { name: "Use this template" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Name your site" })).toBeVisible();
  await expect(dialog.locator("span", { hasText: /^Dental & Health Clinic$/ })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("unknown templates and pages show the not-found page", async ({ page }) => {
  await logIn(page, user);
  // With Cache Components the status can be 200 once streaming starts; the page is still the not-found page.
  for (const path of ["/preview/template/nope", "/preview/template/cafe/not-a-page", "/preview/template/constructor"]) {
    await page.goto(path);
    await expect(page.getByText("This page could not be found."), path).toBeVisible();
  }
});

test("a Real Estate site gets its own copies of the template photos", async ({ page }) => {
  await admin.from("sites").delete().eq("owner_id", user.userId);
  await logIn(page, user);
  await page.goto("/dashboard?template=real-estate");
  const dialog = page.getByRole("dialog");
  const subdomain = `e2e-re-${Date.now().toString(36)}`;
  await dialog.getByLabel("Business name").fill("Keystone Homes");
  await dialog.getByLabel("Free address").fill(subdomain);
  await expect(dialog.getByText(`${subdomain}.`)).toBeVisible();
  await dialog.getByRole("button", { name: "Create site" }).click();
  await page.waitForURL(/\/dashboard\/sites\//);

  const { data: site } = await admin.from("sites").select("id").eq("subdomain", subdomain).single();
  const { data: files } = await admin.storage.from("site-images").list(site!.id);
  expect(files?.length).toBe(12);
  const { data: pages } = await admin.from("pages").select("draft_data").eq("site_id", site!.id);
  const json = JSON.stringify(pages);
  expect(json).not.toContain("template:");
  expect(json).toContain(`${site!.id}/`);

  // The owner's preview shows the copied photos.
  await page.goto(`/preview/${site!.id}`);
  const hero = page.locator("main img").first();
  await expect(hero).toHaveAttribute("src", new RegExp(`/site-images/${site!.id}/`));
  await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

for (const id of ["real-estate", "hair-salon"]) {
  test(`${id} preview, desktop and mobile`, async ({ page }) => {
    await logIn(page, user);
    await page.goto(`/preview/template/${id}`);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    // Every photo on the page loaded.
    const broken = await page.locator("main img").evaluateAll((imgs) => imgs.filter((i) => !(i as HTMLImageElement).naturalWidth).length);
    expect(broken).toBe(0);
    await page.screenshot({ path: `test-results/${id}-desktop.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `test-results/${id}-mobile.png`, fullPage: false });
  });
}
