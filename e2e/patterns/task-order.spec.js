import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";

const release = "Write the release notes for the next version";
const printer = "Call the printer";
const tasks = (page) => page.getByRole("list", { name: "Tasks", exact: true }).getByRole("listitem");
const task = (page, title) => tasks(page).filter({ hasText: title });
const move = (page, title) => task(page, title).getByRole("button", { name: "Move", exact: true });

/** Expects the tasks in this order, each with its own badge. */
async function expectOrder(page, titles) {
  const badge = { [release]: "Today", [printer]: "Friday" };
  await expect(tasks(page)).toHaveText(titles.map((title) => new RegExp(`${title}.*${badge[title]}`)));
}

/** Drags the handle of `title` with the mouse to `part` of the height of the task `over`. */
async function drag(page, title, over, part) {
  const from = await move(page, title).boundingBox();
  const to = await task(page, over).boundingBox();
  const x = from.x + from.width / 2;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, to.y + to.height * part, { steps: 10 });
  await page.mouse.up();
}

test.describe("task-order", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/task-order");
  });

  test("shows every text of task-order.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/task-order"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await drag(page, release, printer, 0.8);
    await expectOrder(page, [printer, release]);
    await expectPrivate();
  });

  test('show each item in Tasks like the samples in "Tasks"', async ({ page }) => {
    await expectOrder(page, [release, printer]);
    for (const title of [release, printer]) await expect(move(page, title)).toBeVisible();
  });

  test('when "Move" is dragged', async ({ page }) => {
    await drag(page, release, printer, 0.8);
    await expectOrder(page, [printer, release]);
    await drag(page, release, printer, 0.2);
    await expectOrder(page, [release, printer]);
  });

  test.describe("on a touch screen", () => {
    test.use({ hasTouch: true });

    test('when "Move" is dragged by touch', async ({ page }) => {
      const from = await move(page, release).boundingBox();
      const to = await task(page, printer).boundingBox();
      const x = from.x + from.width / 2;
      const start = from.y + from.height / 2;
      const end = to.y + to.height * 0.8;
      const session = await page.context().newCDPSession(page);
      const touch = (type, ...touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });

      await touch("touchStart", { x, y: start });
      for (let step = 1; step <= 10; step++) await touch("touchMove", { x, y: start + ((end - start) * step) / 10 });
      await touch("touchEnd");
      await expectOrder(page, [printer, release]);
    });
  });

  test("moves a task with the arrow keys on its handle", async ({ page }) => {
    await move(page, release).press("ArrowUp");
    await expectOrder(page, [release, printer]);
    await move(page, release).press("ArrowDown");
    await expectOrder(page, [printer, release]);
    await move(page, release).press("ArrowDown");
    await expectOrder(page, [printer, release]);
    await move(page, release).press("ArrowUp");
    await expectOrder(page, [release, printer]);
  });

  test("lines=1 cuts a long title to one line with an ellipsis", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const cut = await page.getByText(release, { exact: true }).evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        oneLine: node.getBoundingClientRect().height < parseFloat(style.lineHeight) * 1.5,
        ellipsis:
          (style.textOverflow === "ellipsis" && node.scrollWidth > node.clientWidth) ||
          (style.webkitLineClamp === "1" && node.scrollHeight > node.clientHeight),
      };
    });
    expect(cut).toEqual({ oneLine: true, ellipsis: true });
  });
});
