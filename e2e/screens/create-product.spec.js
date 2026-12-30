import { expect, test } from "@playwright/test";
import {
  expectAccessibleAt320,
  expectBackFrom,
  expectFailed,
  expectRejected,
  expectShown,
  field,
  nextScreen,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

/** Each limited value sits on its limit, so a successful save also shows that the limit is allowed. */
const valid = {
  "Product name": "a".repeat(120),
  SKU: "SKU-1",
  Price: "0",
  Description: "a".repeat(1000),
  "Inventory quantity": "0",
};

async function submit(page, values = {}) {
  for (const [label, value] of Object.entries({ ...valid, ...values })) await field(page, label).fill(value);
  await page.getByRole("button", { name: "Save Product", exact: true }).click();
}

test.describe("create-product", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/create-product");
  });

  test("shows every text of create-product.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/create-product"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("a failure alert is scrolled into view in a short window", async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 320 });
    await openScreen(page, "screens/create-product", "?result=network");
    await submit(page);
    await expect(page.getByRole("alert")).toBeInViewport({ ratio: 1 });
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await submit(page);
    await expect(nextScreen(page, "Product Detail")).toBeVisible();
    await expectPrivate();
  });

  test('when "Cancel" is pressed', async ({ page }) => {
    await page.getByRole("link", { name: "Cancel", exact: true }).click();
    await expectBackFrom(page, "Product Catalog", field(page, "SKU"));
  });

  for (const [key, label, value, message] of [
    ["productName validation required", "Product name", "", "Product name is required."],
    ["productName validation max 120", "Product name", "a".repeat(121), "Product name must be at most 120 characters."],
    ["sku validation required", "SKU", "", "SKU is required."],
    ["price validation min 0", "Price", "-1", "Price must be at least 0."],
    ["description validation max 1000", "Description", "a".repeat(1001), "Description must be at most 1000 characters."],
    ["inventoryQuantity validation min 0", "Inventory quantity", "-1", "Inventory quantity must be at least 0."],
  ]) {
    test(key, async ({ page }) => {
      await expect(field(page, label)).not.toHaveAttribute("aria-invalid", "true");
      await submit(page, { [label]: value });
      await expectRejected(page, field(page, label), message);
    });
  }

  test("price validation required, while fields without it may stay empty", async ({ page }) => {
    await submit(page, { Price: "", Description: "", "Inventory quantity": "" });
    await expectRejected(page, field(page, "Price"), "Price is required.");
    await expect(field(page, "Description")).not.toHaveAttribute("aria-invalid", "true");
    await expect(field(page, "Inventory quantity")).not.toHaveAttribute("aria-invalid", "true");
  });

  for (const [label, typed] of [
    ["Inventory quantity", "-e"],
    ["Price", "1e"],
  ]) {
    test(`${label} rejects "${typed}" as not a number`, async ({ page }) => {
      for (const [other, value] of Object.entries(valid)) if (other !== label) await field(page, other).fill(value);
      await field(page, label).pressSequentially(typed);
      await page.getByRole("button", { name: "Save Product", exact: true }).click();
      await expectRejected(page, field(page, label), `${label} must be a number.`);
    });
  }

  test("clearing a field that held only \"-\" removes its not-a-number error", async ({ page }) => {
    const quantity = field(page, "Inventory quantity");
    for (const [other, value] of Object.entries(valid)) if (other !== "Inventory quantity") await field(page, other).fill(value);
    await quantity.pressSequentially("-");
    await page.getByRole("button", { name: "Save Product", exact: true }).click();
    await expectRejected(page, quantity, "Inventory quantity must be a number.");

    await quantity.press("Backspace");
    expect(await quantity.evaluate((node) => node.validity.badInput), "the typed \"-\" is gone").toBe(false);
    await expect(quantity).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Inventory quantity must be a number.", { exact: true })).toHaveCount(0);
  });

  test('createProduct success transition "Product Detail"', async ({ page }) => {
    await submit(page);
    await expectBackFrom(page, "Product Detail", field(page, "SKU"));
  });
});

for (const [name, message] of [
  ["duplicatedSku", "A product with this SKU already exists"],
  ["network", "Unable to save product"],
]) {
  test(`createProduct exception ${name}`, async ({ page }) => {
    await openScreen(page, "screens/create-product", `?result=${name}`);
    await submit(page);
    await expectFailed(page, message);
  });
}
