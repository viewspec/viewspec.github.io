import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";
import { scrollerOf } from "./scroll.js";

const sampled = ["Kenya", "Korea", "Kuwait"];
const country = (page) => page.getByLabel("Country", { exact: true });
const clear = (page) => page.getByRole("button", { name: "Clear", exact: true });
const popup = (page) => page.getByRole("dialog", { name: "Countries", exact: true });
const results = (page) => page.getByRole("list", { name: "Results", exact: true }).getByRole("button");
const result = (page, name) => results(page).filter({ hasText: new RegExp(`^${name}$`) });
const none = (page) => page.getByText("No country found.", { exact: true });

/** The box of the field with its pinned icon and button. */
const fieldBox = (page) =>
  country(page).evaluate((input) => {
    let node = input.parentElement;
    while (!node.querySelector("button")) node = node.parentElement;
    const { x, y, width, height } = node.getBoundingClientRect();
    return { x, y, width, height };
  });

/** Every listed country holds `typed`, in any case. */
async function expectFiltered(page, typed) {
  await expect(results(page).first()).toBeVisible();
  for (const text of await results(page).allTextContents()) expect(text.toLowerCase()).toContain(typed.toLowerCase());
}

test.describe("country-search", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/country-search");
  });

  test("shows every text of country-search.vl", async ({ page }) => {
    const later = ["Countries", "Results", "No country found.", ...sampled];
    await expectShown(page, vlTexts("patterns/country-search").filter((value) => !later.includes(value)));
    await country(page).fill("k");
    await expectShown(page, ["Countries", "Results", ...sampled]);
    await country(page).fill("zzzz");
    await expectShown(page, ["No country found."]);
  });

  test("fits 320px and has no axe violations in light and dark, closed and open", async ({ page }) => {
    await expectAccessibleAt320(page);
    await country(page).fill("k");
    await expect(popup(page)).toBeVisible();
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await country(page).fill("ko");
    await result(page, "Korea").click();
    await expect(country(page)).toHaveValue("Korea");
    await expectPrivate();
  });

  test('when "Country" changes', async ({ page }) => {
    await expect(popup(page)).toHaveCount(0);
    await country(page).pressSequentially("ken");
    await expect(popup(page)).toBeVisible();
    await expect(popup(page)).not.toHaveAttribute("aria-modal", "true");
    await expect(country(page)).toBeFocused();
    await expect(result(page, "Kenya")).toBeVisible();
  });

  test('show each item in Countries like the samples in "Results"', async ({ page }) => {
    await country(page).fill("k");
    for (const name of sampled) await expect(result(page, name)).toHaveCount(1);
    await expectFiltered(page, "k");
    await country(page).fill("KEN");
    await expect(result(page, "Korea")).toHaveCount(0);
    await expect(result(page, "Kenya")).toHaveCount(1);
    await expectFiltered(page, "KEN");
  });

  test("a trailing space still finds the country", async ({ page }) => {
    await country(page).fill("Kenya ");
    await expect(result(page, "Kenya")).toBeVisible();
  });

  test('show "No country found." when Countries is empty', async ({ page }) => {
    await country(page).fill("k");
    await expect(results(page).first()).toBeVisible();
    await expect(none(page)).toBeHidden();
    await country(page).fill("zzzz");
    await expect(none(page)).toBeVisible();
    await expect(results(page)).toHaveCount(0);
  });

  test('when "Kenya", "Korea", or "Kuwait" is pressed', async ({ page }) => {
    for (const name of sampled) {
      await country(page).fill(name.slice(0, 2));
      await result(page, name).click();
      await expect(country(page)).toHaveValue(name);
      await expect(popup(page)).toHaveCount(0);
    }
  });

  test('when "Clear" is pressed', async ({ page }) => {
    await country(page).fill("ko");
    await result(page, "Korea").click();
    await clear(page).click();
    await expect(country(page)).toHaveValue("");
  });

  test("Escape closes the countries", async ({ page }) => {
    await country(page).fill("k");
    await expect(popup(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popup(page)).toHaveCount(0);
  });

  test("width=anchor makes the countries as wide as the field", async ({ page }) => {
    await country(page).fill("k");
    await expect.poll(async () => Math.abs((await popup(page).boundingBox()).width - (await fieldBox(page)).width)).toBeLessThanOrEqual(2);
  });

  test("height=sm scrolls many countries inside the popup", async ({ page }) => {
    await country(page).fill("a");
    const box = await (await scrollerOf(results(page).first())).boundingBox();
    expect(box.height).toBeLessThan(page.viewportSize().height / 2);
    await results(page).last().scrollIntoViewIfNeeded();
    await expect(results(page).last()).toBeInViewport();
  });

  test('pin keeps the search icon at the left and "Clear" at the right inside the field', async ({ page }) => {
    const field = await fieldBox(page);
    const button = await clear(page).boundingBox();
    const icon = await country(page).evaluate((input) => {
      let node = input.parentElement;
      while (!node.querySelector("button")) node = node.parentElement;
      return node.querySelector("svg").getBoundingClientRect().x;
    });
    expect(icon - field.x).toBeGreaterThanOrEqual(0);
    expect(icon - field.x).toBeLessThanOrEqual(24);
    expect(field.x + field.width - (button.x + button.width)).toBeGreaterThanOrEqual(0);
    expect(field.x + field.width - (button.x + button.width)).toBeLessThanOrEqual(24);
    expect(button.y).toBeGreaterThanOrEqual(field.y);
    expect(button.y + button.height).toBeLessThanOrEqual(field.y + field.height);
  });
});
