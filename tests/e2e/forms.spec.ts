import { expect, test, type Page } from "@playwright/test";
import { CONTACT_HONEYPOT } from "@/lib/forms/schema";
import { admin, createTestSite, logIn, publicUrl, removeTestSite, type TestSite } from "./helpers";

// Milestone 5: a contact form submission is saved (and emailed when Resend is
// configured), shows in the dashboard, and spam and cross-site posts are kept out.

let site: TestSite;
test.beforeEach(async () => {
  site = await createTestSite();
});
test.afterEach(async () => {
  await removeTestSite(site);
});

async function publishFromDashboard(page: Page) {
  await logIn(page, site);
  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: /Your site is live/ })).toBeVisible({ timeout: 60_000 });
  await dialog.getByRole("button", { name: "Close" }).click();
}

async function submissions() {
  const { data, error } = await admin.from("form_submissions").select("page_path, data, is_spam, read_at").eq("site_id", site.siteId);
  if (error) throw error;
  return data;
}

test("a visitor's message is saved, confirmed on the page and shown in the dashboard", async ({ page, context }) => {
  await publishFromDashboard(page);

  const visitor = await context.browser()!.newPage();
  await visitor.goto(publicUrl(site, "/contact"));
  const form = visitor.locator("form[action='/api/public/forms']");
  await form.getByLabel("Name").fill("Sam Visitor");
  await form.getByLabel("Email").fill("sam@example.com");
  await form.getByLabel("How can we help?").fill("My boiler is making a noise.");
  await form.getByRole("button").click();

  await expect(visitor).toHaveURL(/\/contact#cf-.+-sent$/);
  await expect(visitor.getByText("Thanks! Your message has been sent.")).toBeVisible();
  await expect(visitor.getByText(/couldn.t be sent/)).toBeHidden();

  expect(await submissions()).toEqual([
    {
      page_path: "/contact",
      data: { name: "Sam Visitor", email: "sam@example.com", message: "My boiler is making a noise." },
      is_spam: false,
      read_at: null,
    },
  ]);

  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("tab", { name: "Enquiries" }).click();
  await expect(page.getByText("My boiler is making a noise.")).toBeVisible();
  await expect(page.getByText("New", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByRole("button", { name: "Mark as unread" })).toBeVisible();
  expect((await submissions())[0].read_at).not.toBeNull();
  await visitor.close();
});

test("spam, cross-site posts and unpublished sites are kept out", async ({ page, context, request }) => {
  // Node can't resolve *.localhost names as browsers do: send to 127.0.0.1 with the site's Host header.
  const endpoint = "http://127.0.0.1:3000/api/public/forms";
  const siteHost = { host: `${site.subdomain}.localhost:3000` };
  const fields = { name: "Bot", email: "bot@example.com", message: "Buy now" };

  // Not published yet: no site to send to.
  expect((await request.post(endpoint, { form: fields, headers: siteHost, maxRedirects: 0 })).status()).toBe(404);

  await publishFromDashboard(page);

  // A form on another website can't post here.
  const cross = await request.post(endpoint, { form: fields, headers: { ...siteHost, origin: "https://evil.example" }, maxRedirects: 0 });
  expect(cross.status()).toBe(403);

  // The endpoint doesn't exist on the app host.
  expect((await request.post(endpoint, { form: fields, headers: { host: "app.localhost:3000" }, maxRedirects: 0 })).status()).toBe(404);

  // A bot filling the hidden field sees success, but the message is filed as spam and not shown.
  const visitor = await context.browser()!.newPage();
  await visitor.goto(publicUrl(site, "/contact"));
  const form = visitor.locator("form[action='/api/public/forms']");
  await form.locator(`input[name='${CONTACT_HONEYPOT}']`).evaluate((el: HTMLInputElement) => (el.value = "http://spam.example"));
  await form.getByLabel("Name").fill("Bot");
  await form.getByLabel("Email").fill("bot@example.com");
  await form.getByLabel("How can we help?").fill("Buy now");
  await form.getByRole("button").click();
  await expect(visitor.getByText("Thanks! Your message has been sent.")).toBeVisible();
  expect((await submissions()).map((s) => s.is_spam)).toEqual([true]);

  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("tab", { name: "Enquiries" }).click();
  await expect(page.getByText("No enquiries yet.")).toBeVisible();
  await visitor.close();
});

test("free accounts see the Pro note on the Domain tab", async ({ page }) => {
  await logIn(page, site);
  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("tab", { name: "Domain" }).click();
  await expect(page.getByText("Custom domains are included with Pro")).toBeVisible();
  await expect(page.getByRole("button", { name: "Connect domain" })).toHaveCount(0);
});
