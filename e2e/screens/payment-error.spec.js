import { expect, test } from "@playwright/test";
import {
  expectAccessibleAt320,
  expectBackFrom,
  expectFailed,
  expectShown,
  nextScreen,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

const retry = (page) => page.getByRole("button", { name: "Retry Payment", exact: true });

test.describe("payment-error", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/payment-error");
  });

  test("shows every text of payment-error.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/payment-error"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was chosen", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await page.getByRole("checkbox", { name: "Email receipt", exact: true }).check();
    await retry(page).click();
    await expect(nextScreen(page, "Payment Complete")).toBeVisible();
    await expectPrivate();
  });

  for (const [link, target] of [["Use another payment method", "Payment Method"], ["Contact support", "Support"]]) {
    test(`when "${link}" is pressed`, async ({ page }) => {
      await page.getByRole("link", { name: link, exact: true }).click();
      await expectBackFrom(page, target, retry(page));
    });
  }

  test('retryPayment success transition "Payment Complete"', async ({ page }) => {
    await retry(page).click();
    await expectBackFrom(page, "Payment Complete", retry(page));
  });
});

for (const [name, message] of [
  ["cardDeclined", "The card was declined"],
  ["network", "Unable to retry payment"],
]) {
  test(`retryPayment exception ${name}`, async ({ page }) => {
    await openScreen(page, "screens/payment-error", `?result=${name}`);
    await retry(page).click();
    await expectFailed(page, message);
  });
}
