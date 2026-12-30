import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectBackFrom, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { scrollerOf, scrollTo } from "./scroll.js";

const names = ["Alice", "Andrew", "Bora", "Brian"];
const link = (page, name) => page.getByRole("link", { name, exact: true });
const letter = (page, value) => page.getByText(value, { exact: true });

test.describe("contacts", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/contacts");
  });

  test("shows every text of contacts.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/contacts"));
    expect(await page.getByRole("link").count()).toBeGreaterThan(names.length);
    expect(await page.getByRole("list").count()).toBeGreaterThan(2);
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await link(page, "Alice").click();
    await expectBackFrom(page, "Contact", link(page, "Alice"));
    await expectPrivate();
  });

  test('when "Alice", "Andrew", "Bora", or "Brian" is pressed', async ({ page }) => {
    for (const name of names) {
      await link(page, name).click();
      await expectBackFrom(page, "Contact", link(page, name));
    }
  });

  test("height=full fills the screen and scrolls the names inside it", async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 400 });
    const box = await (await scrollerOf(link(page, "Alice"))).boundingBox();
    expect(box.height).toBeGreaterThan(320);
    expect(box.y + box.height).toBeLessThanOrEqual(401);
  });

  test("pin=top keeps each letter until the next group arrives", async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 400 });
    const scroller = await scrollerOf(link(page, "Alice"));
    const top = async () => (await scroller.boundingBox()).y;
    const past = async (value) => {
      const group = await page.getByRole("list").filter({ has: letter(page, value) }).elementHandle();
      const position = await group.evaluate(
        (list, node) => list.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop + 20,
        scroller,
      );
      await scrollTo(scroller, { scrollTop: position });
    };

    await past("A");
    await expect.poll(async () => Math.abs((await letter(page, "A").boundingBox()).y - (await top()))).toBeLessThanOrEqual(2);
    await past("B");
    await expect.poll(async () => Math.abs((await letter(page, "B").boundingBox()).y - (await top()))).toBeLessThanOrEqual(2);
    const a = await letter(page, "A").boundingBox();
    expect(a.y + a.height).toBeLessThanOrEqual((await top()) + 1);
  });
});
