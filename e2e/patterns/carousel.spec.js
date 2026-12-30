import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectBackFrom, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { scrollerOf, scrollTo } from "./scroll.js";

const names = ["Beach at sunrise", "Harbor at noon", "Lighthouse at night"];
const photo = (page, name) => page.getByRole("button", { name, exact: true });

test.describe("carousel", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/carousel");
  });

  test("shows every text of carousel.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/carousel"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await photo(page, names[0]).click();
    await expectBackFrom(page, "Photo", photo(page, names[0]));
    await expectPrivate();
  });

  test('when "Beach at sunrise", "Harbor at noon", or "Lighthouse at night" is pressed', async ({ page }) => {
    for (const name of names) {
      await photo(page, name).click();
      await expectBackFrom(page, "Photo", photo(page, name));
    }
  });

  test("peek shows a part of the next photo beside a nearly full width one", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const view = await (await scrollerOf(photo(page, names[0]), "x")).boundingBox();
    const first = await photo(page, names[0]).boundingBox();
    const second = await photo(page, names[1]).boundingBox();
    expect(first.width).toBeGreaterThan(view.width * 0.6);
    expect(first.x + first.width).toBeLessThanOrEqual(view.x + view.width);
    expect(second.x, "the next photo starts in sight").toBeLessThan(view.x + view.width - 4);
    expect(second.x + second.width, "the next photo is cut off").toBeGreaterThan(view.x + view.width);
  });

  test("snap settles a partial scroll on the next photo", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const scroller = await scrollerOf(photo(page, names[0]), "x");
    const first = await photo(page, names[0]).boundingBox();
    const second = await photo(page, names[1]).boundingBox();
    await scrollTo(scroller, { scrollLeft: Math.round((second.x - first.x) * 0.8) });
    await expect.poll(async () => Math.abs((await photo(page, names[1]).boundingBox()).x - first.x)).toBeLessThanOrEqual(2);
  });
});
