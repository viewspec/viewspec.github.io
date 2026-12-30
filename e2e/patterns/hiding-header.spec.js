import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectBackFrom, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { scrollerOf, scrollTo, scrollTop } from "./scroll.js";

const home = (page) => page.getByRole("link", { name: "Home", exact: true });
const search = (page) => page.getByRole("button", { name: "Search", exact: true });
const article = (page) => page.getByText("Designing for long pages", { exact: true });

/** Whether the control can be seen: it is visible and nothing clips or covers its center. */
const onScreen = (control) =>
  control.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    const hit = document.elementFromPoint(x + width / 2, y + height / 2);
    return node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && node.contains(hit);
  });

async function expectHeader(page, shown) {
  await expect.poll(() => onScreen(home(page)), "Home on screen").toBe(shown);
  await expect.poll(() => onScreen(search(page)), "Search on screen").toBe(shown);
}

async function scrolledDown(page) {
  const scroller = await scrollerOf(article(page));
  await scrollTo(scroller, { scrollTop: 600 });
  await expectHeader(page, false);
  expect(await scrollTop(scroller)).toBeGreaterThan(300);
  return scroller;
}

test.describe("hiding-header", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/hiding-header");
  });

  test("shows every text of hiding-header.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/hiding-header"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    const scroller = await scrolledDown(page);
    await scrollTo(scroller, { scrollTop: 500 });
    await expectHeader(page, true);
    await expectPrivate();
  });

  test('when "Article" is scrolled down', async ({ page }) => {
    await expectHeader(page, true);
    await scrolledDown(page);
  });

  test('when "Article" is scrolled up', async ({ page }) => {
    const scroller = await scrolledDown(page);
    await scrollTo(scroller, { scrollTop: 500 });
    await expectHeader(page, true);
  });

  test("pin=top returns the header at the top of the screen in the middle of the article", async ({ page }) => {
    const scroller = await scrolledDown(page);
    await scrollTo(scroller, { scrollTop: 500 });
    await expectHeader(page, true);
    const top = (await scroller.boundingBox()).y;
    await expect.poll(async () => (await home(page).boundingBox()).y - top).toBeLessThanOrEqual(32);
  });

  test("shows the header when focus moves into it", async ({ page }) => {
    await scrolledDown(page);
    await page.keyboard.press("Tab");
    await expect(home(page)).toBeFocused();
    await expectHeader(page, true);
  });

  test('when "Home" is pressed', async ({ page }) => {
    await home(page).click();
    await expectBackFrom(page, "Home", home(page));
  });

  test('when "Search" is pressed', async ({ page }) => {
    await search(page).click();
    await expectBackFrom(page, "Search", search(page));
  });
});
