import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { scrollerOf, scrollTo } from "./scroll.js";

const filters = (page) => page.getByRole("button", { name: "Filters", exact: true });
const drawer = (page) => page.getByRole("dialog", { name: "Edit filters", exact: true });
const choice = (page, name) => drawer(page).getByRole("checkbox", { name, exact: true });
const apply = (page) => drawer(page).getByRole("button", { name: "Apply", exact: true });
const status = (page, value) => page.getByRole("status").filter({ hasText: value });

/** Waits until the drawer's bottom edge is the viewport's, which is where its slide ends. */
const expectAtBottom = (page) =>
  expect
    .poll(async () => {
      const box = await drawer(page).boundingBox();
      return box && Math.round(box.y + box.height);
    }, "the drawer sits at the bottom")
    .toBe(page.viewportSize().height);

test.describe("filter-drawer", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/filter-drawer");
  });

  test("shows every text of filter-drawer.vl", async ({ page }) => {
    await expectShown(page, ["Filters"]);
    await filters(page).click();
    await expectShown(page, vlTexts("patterns/filter-drawer").filter((value) => value !== "Filters"));
  });

  test("fits 320px and has no axe violations in light and dark, closed and open", async ({ page }) => {
    await expectAccessibleAt320(page);
    await filters(page).click();
    await expect(drawer(page)).toBeVisible();
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was chosen", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await filters(page).click();
    await choice(page, "In stock").check();
    await apply(page).click();
    await expect(status(page, "Filters applied: In stock")).toBeVisible();
    await expectPrivate();
  });

  test('when "Filters" is pressed', async ({ page }) => {
    await expect(drawer(page)).toHaveCount(0);
    await filters(page).click();
    await expectAtBottom(page);
  });

  test('when "Apply" is pressed', async ({ page }) => {
    await filters(page).click();
    await choice(page, "On sale").check();
    await choice(page, "In stock").check();
    await apply(page).click();
    await expect(drawer(page)).toHaveCount(0);
    await expect(status(page, "Filters applied: In stock, On sale")).toHaveText("Filters applied: In stock, On sale");

    await filters(page).click();
    await expect(choice(page, "In stock")).toBeChecked();
    await expect(choice(page, "On sale")).toBeChecked();
    await expect(choice(page, "Free delivery")).not.toBeChecked();
    await choice(page, "In stock").uncheck();
    await choice(page, "On sale").uncheck();
    await apply(page).click();
    await expect(status(page, "No filters applied")).toHaveText("No filters applied");
  });

  test('height=full scrolls only the choices and keeps "Apply" in sight', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 400 });
    await filters(page).click();
    await expectAtBottom(page);
    const choices = await scrollerOf(choice(page, "In stock"));
    expect(await drawer(page).evaluate((dialog, node) => dialog !== node && dialog.contains(node), choices)).toBe(true);
    await expect(apply(page)).toBeInViewport({ ratio: 1 });
    const button = await apply(page).boundingBox();
    const hint = drawer(page).getByText("Choose what to see.", { exact: true });
    const hintBox = await hint.boundingBox();
    await scrollTo(choices, { scrollTop: 1e9 });
    await expect(drawer(page).getByRole("checkbox").last()).toBeInViewport();
    expect(await apply(page).boundingBox()).toEqual(button);
    expect(await hint.boundingBox()).toEqual(hintBox);
    expect(await drawer(page).evaluate((dialog) => dialog.scrollHeight - dialog.clientHeight)).toBeLessThanOrEqual(1);
  });
});
