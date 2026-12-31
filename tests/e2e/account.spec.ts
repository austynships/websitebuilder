import { expect, test } from "@playwright/test";
import { createTestSite, logIn, removeTestSite, type TestSite } from "./helpers";

let user: TestSite;

test.beforeAll(async () => {
  user = await createTestSite();
});

test.afterAll(async () => {
  await removeTestSite(user);
});

test("changes the password from the Account page", async ({ page }) => {
  await logIn(page, user);
  await page.goto("/dashboard/account");
  const card = page.getByRole("region", { name: "Change password" });
  const submit = card.getByRole("button", { name: "Change password" });
  const newPassword = `New-${user.password}`;

  // Wrong current password.
  await card.getByLabel("Current password").fill("not-my-password");
  await card.getByLabel("New password", { exact: true }).fill(newPassword);
  await card.getByLabel("Confirm new password").fill(newPassword);
  await submit.click();
  await expect(card.getByRole("alert")).toHaveText("Your current password is incorrect.");

  // Mismatched confirmation. (Fields clear after each submit.)
  await card.getByLabel("Current password").fill(user.password);
  await card.getByLabel("New password", { exact: true }).fill(newPassword);
  await card.getByLabel("Confirm new password").fill(`${newPassword}x`);
  await submit.click();
  await expect(card.getByRole("alert")).toHaveText("The new passwords don't match.");

  // Success, and the new password works at the next log-in.
  await card.getByLabel("Current password").fill(user.password);
  await card.getByLabel("New password", { exact: true }).fill(newPassword);
  await card.getByLabel("Confirm new password").fill(newPassword);
  await submit.click();
  await expect(card.getByRole("status")).toHaveText("Your password has been changed.");
  await expect(card.getByLabel("Current password")).toHaveValue("");
  await page.screenshot({ path: "test-results/account-password.png", fullPage: true });

  await page.context().clearCookies();
  await logIn(page, { ...user, password: newPassword });
  await expect(page).toHaveURL(/\/dashboard/);
});
