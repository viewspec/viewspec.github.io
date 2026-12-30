import { expect, test } from "@playwright/test";
import {
  choose,
  expectAccessibleAt320,
  expectBackFrom,
  expectFailed,
  expectShown,
  field,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

/** One card per price: the two samples of the .vl, then the extra data. */
const all = ["$129.00", "$89.00", "$45.00", "$35.00", "$199.00"];
const names = { "Desk lamp": "$45.00", "Wool scarf": "$35.00", Headphones: "$199.00" };

const search = (page) => field(page, "Search products");
const price = (page, text) => page.getByText(text, { exact: true });
const viewDetails = (page) => page.getByRole("button", { name: "View Details", exact: true });
const nothingFound = (page) => page.getByText("No products found", { exact: true });

async function apply(page, { text = "", category } = {}) {
  await search(page).fill(text);
  if (category) await choose(page, "Category", category);
  await page.getByRole("button", { name: "Apply Filters", exact: true }).click();
}

/** Expects exactly the cards with these prices. */
async function expectCards(page, prices) {
  for (const value of all) await expect(price(page, value), `card ${value}`).toHaveCount(prices.includes(value) ? 1 : 0);
  await expect(viewDetails(page)).toHaveCount(prices.length);
}

test.describe("product-list", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/product-list");
  });

  test("shows every text of product-list.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/product-list"));
  });

  test("shows the two sample cards and three more", async ({ page }) => {
    await expectCards(page, all);
    await expect(page.getByText("Product name", { exact: true })).toHaveCount(2);
    for (const name of Object.keys(names)) await expect(page.getByText(name, { exact: true })).toBeVisible();
    await expect(nothingFound(page)).toHaveCount(0);
    await page.getByRole("combobox", { name: "Category", exact: true }).click();
    await expect(page.getByRole("option")).toHaveText(["All", "Apparel", "Home", "Electronics"]);
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await apply(page, { text: "lamp", category: "Home" });
    await expectCards(page, ["$45.00"]);
    await expectPrivate();
  });

  test('when "View Details" is pressed', async ({ page }) => {
    await viewDetails(page).first().click();
    await expectBackFrom(page, "Product Detail", search(page));
  });

  test("applyProductFilters success invalidate Products by name, in any case, only once applied", async ({ page }) => {
    await search(page).fill("lAMP");
    await expectCards(page, all);
    await apply(page, { text: "lAMP" });
    await expectCards(page, ["$45.00"]);
    await expect(page.getByText("Desk lamp", { exact: true })).toBeVisible();
    await apply(page);
    await expectCards(page, all);
  });

  for (const [category, prices] of [
    ["Apparel", ["$129.00", "$35.00"]],
    ["Home", ["$89.00", "$45.00"]],
    ["Electronics", ["$199.00"]],
  ]) {
    test(`keeps only the ${category} cards`, async ({ page }) => {
      await apply(page, { category });
      await expectCards(page, prices);
    });
  }

  test("shows every category again once All is applied", async ({ page }) => {
    await expect(page.getByRole("combobox", { name: "Category", exact: true })).not.toHaveText(/All|Apparel|Home|Electronics/);
    await apply(page, { category: "Home" });
    await expectCards(page, ["$89.00", "$45.00"]);
    await apply(page, { category: "All" });
    await expectCards(page, all);
  });

  test("keeps only the cards that match both the name and the category", async ({ page }) => {
    await apply(page, { text: "product", category: "Home" });
    await expectCards(page, ["$89.00"]);
  });

  test("says No products found when no card matches, until one does", async ({ page }) => {
    await apply(page, { text: "lamp", category: "Electronics" });
    await expect(nothingFound(page)).toBeVisible();
    await expectCards(page, []);
    await apply(page, { category: "Electronics" });
    await expect(nothingFound(page)).toHaveCount(0);
    await expectCards(page, ["$199.00"]);
  });
});

test("applyProductFilters exception network", async ({ page }) => {
  await openScreen(page, "screens/product-list", "?result=network");
  await apply(page, { text: "lamp" });
  await expectFailed(page, "Unable to refresh products");
  await expectCards(page, all);
});
