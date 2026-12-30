import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { grew, scrollerOf, scrollTo } from "./scroll.js";

const samples = [
  ["Ken", "ken@example.com", "Paid", "$316.00"],
  ["Abe", "abe@example.com", "Paid", "$242.00"],
  ["Silas", "silas@example.com", "Failed", "$874.00"],
  ["Carmella", "carmella@example.com", "Paid", "$721.00"],
];
const table = (page) => page.getByRole("table", { name: "Payments", exact: true });
const rows = (page) => table(page).getByRole("row").filter({ hasText: "@" });
const cells = (row) => row.locator("th, td");
const header = (page) => cells(table(page).getByRole("row").first());

/** Scrolls to the end until no more payments arrive, and returns how often they did. */
async function loadAll(page) {
  const scroller = await scrollerOf(rows(page).first());
  let loads = 0;
  for (; loads < 20; loads++) {
    const before = await rows(page).count();
    await scrollTo(scroller, { scrollTop: 1e9 });
    if (!(await grew(rows(page), before))) break;
  }
  return loads;
}

test.describe("payments-table", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/payments-table");
  });

  test("shows every text of payments-table.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/payments-table"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    const before = await rows(page).count();
    await scrollTo(await scrollerOf(rows(page).first()), { scrollTop: 1e9 });
    expect(await grew(rows(page), before)).toBe(true);
    await expectPrivate();
  });

  test('show each item in Payments like the samples in "Payments"', async ({ page }) => {
    await expect(header(page)).toHaveText(["Customer", "Email", "Status", "Amount"]);
    for (const [index, values] of samples.entries()) await expect(cells(rows(page).nth(index))).toHaveText(values);
    expect(await rows(page).count()).toBeGreaterThan(samples.length);
    for (const row of await rows(page).all()) {
      await expect(cells(row)).toHaveText([/\S/, /@example\.com$/, /\S/, /^\$[\d,]+\.\d{2}$/]);
    }
  });

  test('when "Payments" is scrolled to the end', async ({ page }) => {
    const loads = await loadAll(page);
    expect(loads, "the next payments were loaded").toBeGreaterThan(0);
    expect(loads, "the payments run out").toBeLessThan(20);
    await expect(rows(page)).toHaveCount(42);
    await expect(cells(rows(page).last())).toHaveText(["Ivan", "ivan@example.com", "Paid", "$209.00"]);
    for (const [index, values] of samples.entries()) await expect(cells(rows(page).nth(index))).toHaveText(values);
  });

  test("height=sm scrolls the rows inside the table box", async ({ page }) => {
    const box = await (await scrollerOf(rows(page).first())).boundingBox();
    expect(box.height).toBeLessThan(720 / 2 + 1);
  });

  test("pin=top keeps the header row while the rows scroll", async ({ page }) => {
    const scroller = await scrollerOf(rows(page).first());
    const before = await header(page).first().boundingBox();
    const first = (await rows(page).first().boundingBox()).y;
    await scrollTo(scroller, { scrollTop: 100 });
    await expect.poll(async () => (await rows(page).first().boundingBox()).y).toBeLessThan(first - 50);
    expect(Math.abs((await header(page).first().boundingBox()).y - before.y)).toBeLessThanOrEqual(1);
  });

  test('pin=left keeps the "Customer" column while the table scrolls sideways', async ({ page }) => {
    const scroller = await scrollerOf(rows(page).first(), "x");
    const customer = cells(rows(page).first()).first();
    const amount = cells(rows(page).first()).last();
    const places = [await header(page).first().boundingBox(), await customer.boundingBox()];
    const amountBefore = await amount.boundingBox();
    await scrollTo(scroller, { scrollLeft: 1e9 });
    await expect(amount).toBeInViewport({ ratio: 1 });
    expect((await amount.boundingBox()).x).toBeLessThan(amountBefore.x);
    expect(Math.abs((await header(page).first().boundingBox()).x - places[0].x)).toBeLessThanOrEqual(1);
    expect(Math.abs((await customer.boundingBox()).x - places[1].x)).toBeLessThanOrEqual(1);
  });
});
