import { expect, test } from "@playwright/test";
import {
  choose,
  expectAccessibleAt320,
  expectBackFrom,
  expectFailed,
  expectRejected,
  expectShown,
  field,
  nextScreen,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

const workspace = (page) => field(page, "Workspace name");
const role = (page) => page.getByRole("combobox", { name: "Role", exact: true });

/** `role: null` leaves the select empty. */
async function submit(page, { name = "a".repeat(80), role: choice = "Designer" } = {}) {
  await workspace(page).fill(name);
  if (choice) await choose(page, "Role", choice);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

test.describe("onboarding", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/onboarding");
  });

  test("shows every text of onboarding.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/onboarding"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await submit(page);
    await expect(nextScreen(page, "Home")).toBeVisible();
    await expectPrivate();
  });

  test('when "Skip for now" is pressed', async ({ page }) => {
    await page.getByRole("link", { name: "Skip for now", exact: true }).click();
    await expectBackFrom(page, "Home", workspace(page));
  });

  for (const [key, name, message] of [
    ["workspaceName validation required", "", "Workspace name is required."],
    ["workspaceName validation max 80", "a".repeat(81), "Workspace name must be at most 80 characters."],
  ]) {
    test(key, async ({ page }) => {
      await expect(workspace(page)).not.toHaveAttribute("aria-invalid", "true");
      await submit(page, { name });
      await expectRejected(page, workspace(page), message);
    });
  }

  test("role validation required", async ({ page }) => {
    await expect(role(page)).not.toHaveAttribute("aria-invalid", "true");
    await submit(page, { role: null });
    await expectRejected(page, role(page), "Role is required.");
  });

  test('completeOnboarding success transition "Home"', async ({ page }) => {
    await submit(page);
    await expectBackFrom(page, "Home", workspace(page));
  });
});

test("completeOnboarding exception network", async ({ page }) => {
  await openScreen(page, "screens/onboarding", "?result=network");
  await submit(page);
  await expectFailed(page, "Unable to complete onboarding");
});
