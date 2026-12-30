import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectFailed, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";

const text = (page, value) => page.getByText(value, { exact: true });
const acknowledge = (page) => page.getByRole("button", { name: "Acknowledge Alert", exact: true });
const activity = (page) => page.getByRole("list", { name: "Recent activity", exact: true }).getByRole("listitem");

test.describe("operations-dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/operations-dashboard");
  });

  test("shows every text of operations-dashboard.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/operations-dashboard"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await acknowledge(page).click();
    await expect(acknowledge(page)).toHaveCount(0);
    await expectPrivate();
  });

  test("when the screen opens", async ({ page }) => {
    for (const value of ["$42,800", "1,284", "96%", "7", "Critical alert"]) await expect(text(page, value)).toBeVisible();
    await expect(activity(page).first()).toBeVisible();
  });

  test('show each item in RecentActivity like the samples in "Recent activity"', async ({ page }) => {
    await expect(activity(page).nth(0)).toHaveText("Order #1042 shipped");
    await expect(activity(page).nth(1)).toHaveText("Inventory threshold reached");
    expect(await activity(page).count()).toBeGreaterThan(2);
    for (const item of await activity(page).all()) await expect(item).toHaveText(/\S/);

    const scrollsInside = await activity(page).last().evaluate((item) => {
      for (let node = item.parentElement; node && !["MAIN", "BODY", "HTML"].includes(node.tagName); node = node.parentElement) {
        if (["auto", "scroll"].includes(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return true;
      }
      return false;
    });
    expect(scrollsInside, "the list scrolls on its own").toBe(true);
    await activity(page).last().scrollIntoViewIfNeeded();
    await expect(activity(page).last()).toBeInViewport();
  });

  test('when "Acknowledge Alert" is pressed', async ({ page }) => {
    await acknowledge(page).click();
    await expect(acknowledge(page)).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /^Next screen:/ })).toHaveCount(0);
  });

  test("acknowledgeAlert success invalidate Alerts", async ({ page }) => {
    await acknowledge(page).click();
    await expect(text(page, "Critical alert")).toHaveCount(0);
    await expect(acknowledge(page)).toHaveCount(0);
  });

  test("acknowledgeAlert success invalidate DashboardMetrics", async ({ page }) => {
    await acknowledge(page).click();
    await expect(text(page, "6")).toBeVisible();
    await expect(text(page, "7")).toHaveCount(0);
    await expect(text(page, "Open Alerts")).toBeVisible();
  });
});

test("acknowledgeAlert exception network", async ({ page }) => {
  await openScreen(page, "screens/operations-dashboard", "?result=network");
  await acknowledge(page).click();
  await expectFailed(page, "Unable to acknowledge alert");
  await expect(text(page, "Critical alert")).toBeVisible();
  await expect(acknowledge(page)).toBeVisible();
  await expect(text(page, "7")).toBeVisible();
  await expect(text(page, "6")).toHaveCount(0);
});
