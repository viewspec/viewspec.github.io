import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import {
  choose,
  expectAccessibleAt,
  expectAccessibleAt320,
  expectBackFrom,
  expectShown,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

/** The live screen shows orders.vl at 720px and wider, and orders.mobile.vl below. */
const wide = { width: 1000, height: 720 };
const narrow = { width: 390, height: 844 };

const empty = "No orders match these filters";
const samples = [
  ["#1042", "Mina Park", "Open", "$84.00"],
  ["#1041", "Jonas Weber", "Shipped", "$132.50"],
];

const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const emptyMessage = (page) => page.getByText(empty, { exact: true }).filter({ visible: true });
const dialog = (page) => page.getByRole("dialog", { name: "Filters", exact: true });
const rows = (page) =>
  page.getByRole("table", { name: "Recent orders", exact: true }).getByRole("row").filter({ hasText: "#" });
const cards = (page) => page.getByRole("list", { name: "Recent orders", exact: true }).getByRole("listitem");

/** Fills the filter form inside `scope` and applies it. An unset `status` leaves the select empty. */
async function fillAndApply(page, scope, { search = "", status } = {}) {
  await scope.getByLabel("Search orders", { exact: true }).fill(search);
  if (status) await choose(page, "Status", status);
  await button(scope, "Apply filters").click();
}

const applyWide = (page, filters) => fillAndApply(page, page, filters);

async function applyNarrow(page, filters) {
  await button(page, "Filters").click();
  await fillAndApply(page, dialog(page), filters);
}

/** Expects exactly these sample orders, each with all of its values and its "View order". */
async function expectOrders(items, numbers) {
  const listed = samples.filter(([number]) => numbers.includes(number));
  await expect(items).toHaveCount(listed.length);
  for (const [index, values] of listed.entries()) {
    for (const value of values) await expect(items.nth(index).getByText(value, { exact: true })).toBeVisible();
    await expect(button(items.nth(index), "View order")).toBeVisible();
  }
}

/** Presses `Export` and returns the downloaded file. */
async function exportOrders(page) {
  const [download] = await Promise.all([page.waitForEvent("download"), button(page, "Export").click()]);
  expect(download.suggestedFilename()).toBe("orders.csv");
  return readFile(await download.path(), "utf8");
}

/** Expects one line of the file for each of these sample orders, and nothing of the others. */
function expectExported(content, numbers) {
  const lines = content.split(/\r?\n/);
  for (const [number, customer, status, total] of samples) {
    const found = lines.filter((line) => line.includes(number.slice(1)));
    if (!numbers.includes(number)) {
      expect(found, `no line for ${number}`).toEqual([]);
      expect(content).not.toContain(customer);
      continue;
    }
    expect(found, `one line for ${number}`).toHaveLength(1);
    for (const value of [customer, status, total.slice(1)]) expect(found[0]).toContain(value);
  }
}

const bothNumbers = samples.map(([number]) => number);

for (const [width, shown, hidden] of [
  [720, "Export", "Filters"],
  [719, "Filters", "Export"],
]) {
  test(`shows the ${shown === "Export" ? "wide" : "narrow"} layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await openScreen(page, "screens/orders");
    await expect(button(page, shown)).toBeVisible();
    await expect(button(page, hidden)).toHaveCount(0);
    await expect(page.getByRole("table")).toHaveCount(shown === "Export" ? 1 : 0);
  });
}

test.describe("orders, wide layout", () => {
  test.use({ viewport: wide });

  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/orders");
  });

  test("shows every text of orders.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/orders").filter((value) => value !== empty));
    await page.getByRole("combobox", { name: "Status", exact: true }).click();
    await expect(page.getByRole("option")).toHaveText(["All", "Open", "Shipped"]);
    await page.keyboard.press("Escape");
    await applyWide(page, { search: "nobody" });
    await expectShown(page, [empty]);
  });

  for (const width of [720, 1000]) {
    test(`fits ${width}px and has no axe violations in light and dark`, async ({ page }) => {
      await expectAccessibleAt(page, width);
    });
  }

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await applyWide(page, { search: "Mina", status: "Open" });
    await expectOrders(rows(page), ["#1042"]);
    await exportOrders(page);
    await expectPrivate();
  });

  test('show each item in Orders like the samples in "Recent orders"', async ({ page }) => {
    await expectOrders(rows(page), bothNumbers);
  });

  test('show "No orders match these filters" when Orders is empty', async ({ page }) => {
    await expect(emptyMessage(page)).toHaveCount(0);
    await applyWide(page, { search: "Jonas", status: "Open" });
    await expect(emptyMessage(page)).toBeVisible();
    await expect(rows(page)).toHaveCount(0);
    await applyWide(page, { status: "All" });
    await expect(emptyMessage(page)).toHaveCount(0);
    await expectOrders(rows(page), bothNumbers);
  });

  test('disable "Export" when Orders is empty', async ({ page }) => {
    await expect(button(page, "Export")).toBeEnabled();
    await applyWide(page, { search: "nobody" });
    await expect(button(page, "Export")).toBeDisabled();
    await applyWide(page);
    await expect(button(page, "Export")).toBeEnabled();
  });

  test('when "View order" is pressed', async ({ page }) => {
    await button(page, "View order").first().click();
    await expectBackFrom(page, "Order Detail", rows(page).first());
  });

  test('when "Export" is pressed', async ({ page }) => {
    expectExported(await exportOrders(page), bothNumbers);
    await applyWide(page, { status: "Shipped" });
    await expectOrders(rows(page), ["#1041"]);
    expectExported(await exportOrders(page), ["#1041"]);
  });

  for (const [filters, numbers] of [
    [{ search: "Mina" }, ["#1042"]],
    [{ search: "1041" }, ["#1041"]],
    [{ status: "Open" }, ["#1042"]],
    [{ status: "Shipped" }, ["#1041"]],
  ]) {
    test(`applyFilters success invalidate Orders for ${JSON.stringify(filters)}`, async ({ page }) => {
      await applyWide(page, filters);
      await expectOrders(rows(page), numbers);
    });
  }

  test("applyFilters exception network", async ({ page }) => {
    await openScreen(page, "screens/orders", "?result=network");
    await applyWide(page, { search: "Mina" });
    await expect(page.getByRole("alert").filter({ hasText: "Unable to load orders" })).toBeVisible();
    await expectOrders(rows(page), bothNumbers);
  });
});

test.describe("orders, narrow layout", () => {
  test.use({ viewport: narrow });

  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/orders");
  });

  test("shows every text of orders.mobile.vl", async ({ page }) => {
    const inDialog = ["Search orders", "Status", "All", "Apply filters"];
    await expectShown(page, vlTexts("screens/orders.mobile").filter((value) => value !== empty && !inDialog.includes(value)));
    await button(page, "Filters").click();
    await expectShown(page, ["Filters", "Search orders", "Status", "Apply filters"]);
    await dialog(page).getByRole("combobox", { name: "Status", exact: true }).click();
    await expect(page.getByRole("option")).toHaveText(["All", "Open", "Shipped"]);
    await page.getByRole("option", { name: "All", exact: true }).click();
    await dialog(page).getByLabel("Search orders", { exact: true }).fill("nobody");
    await button(dialog(page), "Apply filters").click();
    await expectShown(page, [empty]);
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await applyNarrow(page, { search: "Mina", status: "Open" });
    await expectOrders(cards(page), ["#1042"]);
    await expectPrivate();
  });

  test('show each item in Orders like the samples in "Recent orders" as cards', async ({ page }) => {
    await expectOrders(cards(page), bothNumbers);
  });

  test('show "No orders match these filters" when Orders is empty, on a narrow screen', async ({ page }) => {
    await expect(emptyMessage(page)).toHaveCount(0);
    await applyNarrow(page, { search: "Jonas", status: "Open" });
    await expect(emptyMessage(page)).toBeVisible();
    await expect(cards(page)).toHaveCount(0);
  });

  test('when "Filters" is pressed', async ({ page }) => {
    await expect(dialog(page)).toHaveCount(0);
    await button(page, "Filters").click();
    await expect(dialog(page)).toBeVisible();
    await expect
      .poll(async () => {
        const box = await dialog(page).boundingBox();
        return Math.round(box.y + box.height);
      }, "the dialog sits at the bottom")
      .toBe(narrow.height);
  });

  test("Filters stays closed after the window widens and narrows again", async ({ page }) => {
    await button(page, "Filters").click();
    await expect(dialog(page)).toBeVisible();
    await page.setViewportSize(wide);
    await expect(page.getByRole("table")).toHaveCount(1);
    await page.setViewportSize(narrow);
    await expect(page.getByRole("table", { includeHidden: true })).toHaveCount(0);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await expect(dialog(page)).toHaveCount(0);
  });

  test('when "View order" is pressed on a card', async ({ page }) => {
    await button(page, "View order").first().click();
    await expectBackFrom(page, "Order Detail", cards(page).first());
  });

  test("applyFilters success invalidate Orders on a narrow screen", async ({ page }) => {
    await applyNarrow(page, { status: "Shipped" });
    await expectOrders(cards(page), ["#1041"]);
    await applyNarrow(page, { status: "All" });
    await expectOrders(cards(page), bothNumbers);
  });

  test('applyFilters success close "Filters"', async ({ page }) => {
    await applyNarrow(page, { search: "Mina" });
    await expect(dialog(page)).toHaveCount(0);
  });

  test("applyFilters exception network keeps Filters open", async ({ page }) => {
    await openScreen(page, "screens/orders", "?result=network");
    await applyNarrow(page, { search: "Mina" });
    await expect(dialog(page).getByRole("alert").filter({ hasText: "Unable to load orders" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expectOrders(cards(page), bothNumbers);
  });
});
