import { expect, test } from "@playwright/test";
import { admin, createTestSite, logIn, removeTestSite, type TestSite } from "./helpers";

// Milestone 6: what the Account page shows for each billing state. Plans are
// set here the way the Stripe webhook sets them; the page itself never does.

let site: TestSite;
test.beforeEach(async () => {
  site = await createTestSite();
});
test.afterEach(async () => {
  await removeTestSite(site);
});

async function setSubscription(values: Record<string, unknown>) {
  const { error } = await admin.from("subscriptions").upsert({ user_id: site.userId, ...values }, { onConflict: "user_id" });
  if (error) throw error;
}

test("Free accounts see the upgrade offer, and returning from Checkout doesn't grant Pro by itself", async ({ page }) => {
  await logIn(page, site);
  await page.goto("/dashboard/account?checkout=success");
  const billing = page.locator("#billing");
  await expect(billing).toContainText("You're on the Free plan.");
  await expect(billing.getByRole("button", { name: /Upgrade to Pro/ })).toBeVisible();
  await expect(billing).toContainText("We're confirming your payment with Stripe");

  // The webhook records the subscription; the waiting page picks it up on its own.
  await setSubscription({ plan: "pro", status: "active", stripe_customer_id: `cus_e2e_${site.subdomain}`, current_period_end: new Date(Date.now() + 30 * 86_400_000).toISOString() });
  await expect(billing).toContainText("Welcome to Pro!", { timeout: 20_000 });
  await expect(billing.getByRole("button", { name: "Manage billing" })).toBeVisible();
});

test("a failed payment asks for a new card but keeps Pro on", async ({ page }) => {
  await setSubscription({ plan: "pro", status: "past_due", stripe_customer_id: `cus_e2e_${site.subdomain}` });
  await logIn(page, site);
  await page.goto("/dashboard/account");
  const billing = page.locator("#billing");
  await expect(billing).toContainText("You're on the Pro plan.");
  await expect(billing.getByRole("alert")).toContainText("Your last payment didn't go through.");

  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("tab", { name: "Domain" }).click();
  await expect(page.getByRole("button", { name: "Connect domain" })).toBeVisible();
});

test("after Pro ends, the custom domain shows its last day", async ({ page }) => {
  await setSubscription({ plan: "pro", status: "active" });
  const { error } = await admin.from("domains").insert({ site_id: site.siteId, hostname: `${site.subdomain}.example.com`, role: "primary", status: "active" });
  if (error) throw error;
  // What the webhook does when the subscription ends.
  const lastDay = new Date(Date.now() + 7 * 86_400_000);
  await setSubscription({ plan: "pro", status: "canceled" });
  await admin.from("domains").update({ disable_after: lastDay.toISOString() }).eq("site_id", site.siteId);

  await logIn(page, site);
  await page.goto("/dashboard/account");
  await expect(page.locator("#billing")).toContainText("Your custom domain keeps working until");
  await expect(page.locator("#billing")).toContainText("You're on the Free plan.");

  await page.goto(`/dashboard/sites/${site.siteId}`);
  await page.getByRole("tab", { name: "Domain" }).click();
  await expect(page.getByText("Your Pro plan has ended. This domain keeps working until")).toBeVisible();
});
