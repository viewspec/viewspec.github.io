import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { fromEnd, grew, scrollerOf, scrollTo, scrollTop } from "./scroll.js";

const samples = [
  "How do I reset it?",
  "Press and hold the button for five seconds.",
  "The light blinks now.",
  "Good. Let go, and it starts again.",
];
const messages = (page) => page.getByRole("list", { name: "Messages", exact: true }).getByRole("listitem");
const latest = (page) => page.getByRole("button", { name: "Latest messages", exact: true });

/** Opens the chat with the clock stopped, so messages arrive only through `page.clock.runFor`. */
async function openPaused(page) {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await openScreen(page, "patterns/chat");
  await expect(messages(page).last()).toBeVisible();
  await page.clock.runFor(100);
  const scroller = await scrollerOf(messages(page).last());
  await expect.poll(() => fromEnd(scroller)).toBeLessThanOrEqual(2);
  return scroller;
}

const toMiddle = async (scroller) =>
  scrollTo(scroller, { scrollTop: await scroller.evaluate((node) => Math.floor((node.scrollHeight - node.clientHeight) / 2)) });

test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
  await openScreen(page, "patterns/chat");
  await expectAccessibleAt320(page);
});

test("shows every text of chat.vl", async ({ page }) => {
  const scroller = await openPaused(page);
  await scrollTo(scroller, { scrollTop: (await scrollTop(scroller)) - 100 });
  await expect(latest(page)).toBeVisible();
  await expectShown(page, vlTexts("patterns/chat"));
});

test("stores and sends nothing", async ({ page }) => {
  const scroller = await openPaused(page);
  const expectPrivate = await watchPrivacy(page);
  const before = await messages(page).count();
  await page.clock.runFor(4000);
  await expect(messages(page)).toHaveCount(before + 1);
  await scrollTo(scroller, { scrollTop: 0 });
  await latest(page).click();
  await expectPrivate();
});

test('show each item in Messages like the samples in "Messages"', async ({ page }) => {
  await openPaused(page);
  const count = await messages(page).count();
  expect(count, "earlier messages above the samples").toBeGreaterThan(samples.length);
  for (const [index, sample] of samples.entries()) {
    await expect(messages(page).nth(count - samples.length + index)).toHaveText(sample);
  }
});

test("height=md keeps the messages scrolling inside their own box", async ({ page }) => {
  const scroller = await openPaused(page);
  const box = await scroller.boundingBox();
  expect(box.height).toBeLessThan(page.viewportSize().height);
  expect(await page.evaluate(() => document.querySelector("main").scrollTop + window.scrollY)).toBe(0);
});

test("follow=end follows each of the three new messages while at the end", async ({ page }) => {
  const scroller = await openPaused(page);
  const before = await messages(page).count();
  await page.clock.runFor(3000);
  await expect(messages(page)).toHaveCount(before);
  for (const [added, wait] of [[1, 1000], [2, 4000], [3, 4000]]) {
    await page.clock.runFor(wait);
    await expect(messages(page)).toHaveCount(before + added);
    await expect.poll(() => fromEnd(scroller)).toBeLessThanOrEqual(2);
    await expect(messages(page).last()).toBeInViewport();
  }
  await page.clock.runFor(12000);
  await expect(messages(page)).toHaveCount(before + 3);
});

test("follow=end leaves the reading position alone away from the end", async ({ page }) => {
  const scroller = await openPaused(page);
  const before = await messages(page).count();
  await toMiddle(scroller);
  await expect(latest(page)).toBeVisible();
  const position = await scrollTop(scroller);
  await page.clock.runFor(4000);
  await expect(messages(page)).toHaveCount(before + 1);
  expect(await scrollTop(scroller)).toBe(position);
});

test('show "Latest messages" when "Messages" is not at the end', async ({ page }) => {
  const scroller = await openPaused(page);
  await expect(latest(page)).toBeHidden();
  await toMiddle(scroller);
  await expect(latest(page)).toBeVisible();
  await scrollTo(scroller, { scrollTop: 1e9 });
  await expect(latest(page)).toBeHidden();
});

test('pin=bottom keeps "Latest messages" at the bottom of the messages', async ({ page }) => {
  const scroller = await openPaused(page);
  const view = await scroller.boundingBox();
  const places = [];
  for (const offset of [100, 200]) {
    await scrollTo(scroller, { scrollTop: 1e9 });
    await scrollTo(scroller, { scrollTop: (await scrollTop(scroller)) - offset });
    await expect(latest(page)).toBeVisible();
    places.push(await latest(page).boundingBox());
  }
  expect(Math.abs(places[0].y - places[1].y)).toBeLessThanOrEqual(1);
  expect(view.y + view.height - (places[0].y + places[0].height)).toBeGreaterThanOrEqual(-1);
  expect(view.y + view.height - (places[0].y + places[0].height)).toBeLessThanOrEqual(24);
});

test('when "Latest messages" is pressed', async ({ page }) => {
  const scroller = await openPaused(page);
  await toMiddle(scroller);
  await latest(page).click();
  await page.clock.runFor(1000);
  await expect.poll(() => fromEnd(scroller)).toBeLessThanOrEqual(2);
  await expect(messages(page).last()).toBeInViewport();
  await expect(latest(page)).toBeHidden();
});

test('when "Messages" is scrolled to the start', async ({ page }) => {
  const scroller = await openPaused(page);
  let loads = 0;
  // At most 8 loads of 200ms each, so the 4 second message timer never fires here.
  for (; loads < 8; loads++) {
    const before = await messages(page).count();
    const reading = await messages(page).first().elementHandle();
    const offset = await reading.evaluate(
      (item, node) => item.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop,
      scroller,
    );
    await scrollTo(scroller, { scrollTop: 0 });
    await page.clock.runFor(200);
    if (!(await grew(messages(page), before))) break;
    await expect
      .poll(async () => Math.abs((await reading.boundingBox()).y - (await scroller.boundingBox()).y - offset))
      .toBeLessThanOrEqual(2);
  }
  expect(loads, "earlier messages were loaded").toBeGreaterThan(0);
  expect(loads, "earlier messages run out").toBeLessThan(8);
});

test("on the example page, messages start to arrive only once the chat is on screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 300 });
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.goto("/examples/patterns/chat/");
  const items = messages(page.frameLocator("iframe"));
  await expect(items.last()).toBeAttached();
  await expect(page.locator("iframe")).not.toBeInViewport();
  const before = await items.count();
  await page.clock.runFor(16000);
  await expect(items).toHaveCount(before);

  await page.locator("iframe").scrollIntoViewIfNeeded();
  await expect
    .poll(async () => {
      await page.clock.runFor(4000);
      return items.count();
    })
    .toBeGreaterThan(before);
});
