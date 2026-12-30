import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectBackFrom, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { fromEnd, scrollerOf, scrollTo, scrollTop } from "./scroll.js";

const list = (page, name) => page.getByRole("list", { name, exact: true });
const section = (page, name) => page.getByRole("region", { name, exact: true });
const onThisPage = (page, name) => list(page, "On this page").getByRole("link", { name, exact: true });
const guide = (page, name) => list(page, "Guides").getByRole("link", { name, exact: true });

async function expectCurrent(page, current) {
  for (const name of ["Install", "Configure"]) {
    if (name === current) await expect(onThisPage(page, name)).toHaveAttribute("aria-current", "location");
    else await expect(onThisPage(page, name)).not.toHaveAttribute("aria-current", "location");
  }
}

/** How far below the top of its column the section starts. */
const offsetIn = async (page, name, column) => (await section(page, name).boundingBox()).y - (await column.boundingBox()).y;

test.describe("documentation", () => {
  test.use({ viewport: { width: 1000, height: 400 } });

  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/documentation");
  });

  test("shows every text of documentation.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/documentation"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await onThisPage(page, "Configure").click();
    await expectCurrent(page, "Configure");
    await expectPrivate();
  });

  test('when Section "Install" or "Configure" comes into view', async ({ page }) => {
    const column = await scrollerOf(section(page, "Install"));
    await expectCurrent(page, "Install");
    await scrollTo(column, { scrollTop: 1e9 });
    await expectCurrent(page, "Configure");
    await scrollTo(column, { scrollTop: 0 });
    await expectCurrent(page, "Install");
  });

  test('when Link "Install" or "Configure" is pressed', async ({ page }) => {
    const column = await scrollerOf(section(page, "Install"));
    await onThisPage(page, "Configure").click();
    await expect
      .poll(async () => Math.abs(await offsetIn(page, "Configure", column)) <= 24 || (await fromEnd(column)) <= 2)
      .toBe(true);
    expect(await scrollTop(column)).toBeGreaterThan(0);
    await expectCurrent(page, "Configure");
    await onThisPage(page, "Install").click();
    await expect.poll(async () => Math.abs(await offsetIn(page, "Install", column))).toBeLessThanOrEqual(24);
    await expectCurrent(page, "Install");
  });

  test("on the example page, pressing an On this page link scrolls the article, never the page", async ({ page }) => {
    await page.goto("/examples/patterns/documentation/");
    const screen = page.frameLocator('iframe[title="Live screen: Documentation"]');
    const column = await scrollerOf(section(screen, "Install"));
    await onThisPage(screen, "Configure").scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    await onThisPage(screen, "Configure").click();
    await expect
      .poll(async () => Math.abs(await offsetIn(screen, "Configure", column)) <= 24 || (await fromEnd(column)) <= 2)
      .toBe(true);
    expect(await scrollTop(column)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY), "outer window.scrollY").toBe(before);
  });

  for (const width of [320, 390]) {
    test(`at ${width}px, pressing "Configure" from the far end of the row brings the article back into view`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      const row = await scrollerOf(list(page, "On this page"), "x");
      const column = await scrollerOf(section(page, "Install"));
      const hiddenLeft = async () => (await row.boundingBox()).x - (await column.boundingBox()).x;
      await scrollTo(row, { scrollLeft: 1e9 });
      expect(await hiddenLeft(), "article cut off on the left before the press").toBeGreaterThan(1);

      await onThisPage(page, "Configure").click();
      await expect.poll(hiddenLeft, { message: "article cut off on the left after the press" }).toBeLessThanOrEqual(1);
    });
  }

  for (const name of ["Getting started", "Settings"]) {
    test(`when "${name}" is pressed`, async ({ page }) => {
      await guide(page, name).click();
      await expectBackFrom(page, name, guide(page, name));
    });
  }

  test("height=full columns sit side by side and scroll on their own", async ({ page }) => {
    const boxes = [];
    for (const column of [list(page, "Guides"), section(page, "Install"), list(page, "On this page")]) {
      boxes.push(await column.boundingBox());
    }
    expect(boxes[1].x).toBeGreaterThanOrEqual(boxes[0].x + boxes[0].width);
    expect(boxes[2].x).toBeGreaterThanOrEqual(boxes[1].x + boxes[1].width);

    const middle = await scrollerOf(section(page, "Install"));
    const view = await middle.boundingBox();
    expect(view.y + view.height).toBeLessThanOrEqual(401);
    await scrollTo(middle, { scrollTop: 1e9 });
    await expect.poll(() => fromEnd(middle)).toBeLessThanOrEqual(2);
    expect(await list(page, "Guides").boundingBox()).toEqual(boxes[0]);
    expect((await list(page, "On this page").boundingBox()).y).toBe(boxes[2].y);
  });

  test("scrolls the columns sideways inside the screen at 320px, never the page", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const row = await scrollerOf(list(page, "On this page"), "x");
    expect(await row.evaluate((node) => node === document.documentElement || node === document.body)).toBe(false);
    await scrollTo(row, { scrollLeft: 1e9 });
    await expect(list(page, "On this page")).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});
