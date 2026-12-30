import { expect, test } from "@playwright/test";
import {
  choose,
  expectAccessibleAt320,
  expectFailed,
  expectRejected,
  expectShown,
  field,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

const valid = { "Display name": "a".repeat(80), Email: "ada@example.com" };

const timezone = (page) => page.getByRole("combobox", { name: "Timezone", exact: true });
const weekly = (page) => page.getByRole("checkbox", { name: "Weekly summary email", exact: true });
const status = (page, text) => page.getByRole("status").filter({ hasText: text });

/** `timezone: null` leaves the select empty. */
async function submit(page, { timezone: zone = "Asia/Seoul", ...values } = {}) {
  for (const [label, value] of Object.entries({ ...valid, ...values })) await field(page, label).fill(value);
  if (zone) await choose(page, "Timezone", zone);
  await weekly(page).check();
  await page.getByRole("button", { name: "Save Settings", exact: true }).click();
}

test.describe("account-settings", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/account-settings");
  });

  test("shows every text of account-settings.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/account-settings"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await submit(page);
    await expect(status(page, "Settings saved")).toBeVisible();
    await expectPrivate();
  });

  test('when "Delete account" is pressed', async ({ page }) => {
    const link = page.getByRole("link", { name: "Delete account", exact: true });
    const dialog = page.getByRole("alertdialog", { name: "Delete account?", exact: true });

    await link.click();
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(status(page, "Account deleted")).toHaveCount(0);

    await link.click();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(status(page, "Account deleted")).toBeVisible();
  });

  for (const [key, label, value, message] of [
    ["displayName validation required", "Display name", "", "Display name is required."],
    ["displayName validation max 80", "Display name", "a".repeat(81), "Display name must be at most 80 characters."],
    ["email validation required", "Email", "", "Email is required."],
    ["email validation email", "Email", "ada", "Enter a valid email address."],
  ]) {
    test(key, async ({ page }) => {
      await expect(field(page, label)).not.toHaveAttribute("aria-invalid", "true");
      await submit(page, { [label]: value });
      await expectRejected(page, field(page, label), message);
      await expect(status(page, "Settings saved")).toHaveCount(0);
    });
  }

  test("timezone validation required", async ({ page }) => {
    await expect(timezone(page)).not.toHaveAttribute("aria-invalid", "true");
    await submit(page, { timezone: null });
    await expectRejected(page, timezone(page), "Timezone is required.");
    await expect(status(page, "Settings saved")).toHaveCount(0);
  });

  test('saveAccountSettings success transition "Account Settings"', async ({ page }) => {
    await expect(status(page, "Settings saved")).toHaveCount(0);
    await submit(page);
    await expect(status(page, "Settings saved")).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Next screen:/ })).toHaveCount(0);
    await expect(field(page, "Display name")).toHaveValue(valid["Display name"]);
    await expect(field(page, "Email")).toHaveValue(valid.Email);
    await expect(timezone(page)).toContainText("Asia/Seoul");
    await expect(weekly(page)).toBeChecked();
  });
});

for (const [name, message] of [
  ["validationFailed", "Please review the highlighted settings"],
  ["network", "Unable to save settings"],
]) {
  test(`saveAccountSettings exception ${name}`, async ({ page }) => {
    await openScreen(page, "screens/account-settings", `?result=${name}`);
    await submit(page);
    await expectFailed(page, message);
    await expect(status(page, "Settings saved")).toHaveCount(0);
  });
}
