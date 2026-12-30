import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { parseViewLayout, readAttribute, walkNodes } from "@viewspec/core";

/** Opens `/live/<example>/`, such as `screens/login`, and fails at once when the page is not there. */
export async function openScreen(page, example, query = "") {
  const path = `/live/${example}/${query}`;
  const response = await page.goto(path);
  expect(response.status(), `GET ${path}`).toBe(200);
}

export const field = (page, label) => page.getByLabel(label, { exact: true });

export const nextScreen = (page, name) => page.getByRole("heading", { name: `Next screen: ${name}`, exact: true });

const anyNextScreen = (page) => page.getByRole("heading", { name: /^Next screen:/ });

/** Expects the next screen `name`, goes `Back`, and expects `returned` to be on the screen again. */
export async function expectBackFrom(page, name, returned) {
  await expect(nextScreen(page, name)).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(returned).toBeVisible();
}

/** The control carries the message, and no next screen opened. */
export async function expectRejected(page, control, message) {
  await expect(control).toHaveAttribute("aria-invalid", "true");
  await expect(control).toHaveAccessibleDescription(message);
  await expect(page.getByText(message, { exact: true })).toBeVisible();
  await expect(anyNextScreen(page)).toHaveCount(0);
}

/** The action failed with the message, and no next screen opened. */
export async function expectFailed(page, message) {
  await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
  await expect(anyNextScreen(page)).toHaveCount(0);
}

/** Picks an option of the select named `label`. */
export async function choose(page, label, option) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

/** Lists the UI texts of `examples/<file>.vl`: every quoted string except the screen title, the summary, and icon names. */
export function vlTexts(file) {
  const texts = new Set();
  walkNodes(parseViewLayout(readFileSync(`examples/${file}.vl`, "utf8")).nodes, (node) => {
    if (["screen", "summary", "Icon"].includes(node.keyword)) return;
    for (const token of node.tokens) {
      const text = token.quoted ?? readAttribute(token).quoted;
      if (text) texts.add(text);
    }
  });
  return [...texts];
}

const namedRoles = ["dialog", "group", "img", "list", "listbox", "navigation", "region", "table"];

/** Expects each text to be on the screen now, as visible text or as an accessible name. */
export async function expectShown(page, texts) {
  const exact = { exact: true };
  for (const text of texts) {
    const found = namedRoles.reduce(
      (locator, role) => locator.or(page.getByRole(role, { name: text, exact: true })),
      page.getByText(text, exact).or(page.getByLabel(text, exact)).or(page.getByPlaceholder(text, exact)).or(page.getByAltText(text, exact)),
    );
    await expect.soft(found.filter({ visible: true }).first(), `"${text}" on the screen`).toBeVisible();
  }
}

/**
 * Starts watching once the page has loaded. Call the returned function after the actions:
 * it expects no request since the start and nothing in web storage, cookies, or IndexedDB.
 */
export async function watchPrivacy(page) {
  await page.waitForLoadState("networkidle");
  const requests = [];
  page.on("request", (request) => requests.push(`${request.method()} ${request.url()}`));
  page.on("websocket", (socket) => requests.push(`WebSocket ${socket.url()}`));
  return async () => {
    const stored = await page.evaluate(async () => ({
      localStorage: Object.keys(localStorage),
      sessionStorage: Object.keys(sessionStorage),
      indexedDB: (await indexedDB.databases()).map((database) => database.name),
    }));
    expect(stored).toEqual({ localStorage: [], sessionStorage: [], indexedDB: [] });
    expect(await page.context().cookies()).toEqual([]);
    expect(requests, "requests after the page loaded").toEqual([]);
  };
}

/** Expects, in light and dark at `width` px wide, no horizontal overflow of the page and zero axe violations. */
export async function expectAccessibleAt(page, width) {
  await page.setViewportSize({ width, height: 720 });
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running" || animation.effect.getComputedTiming().endTime === Infinity));
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(scrollWidth, `page width in ${colorScheme}`).toBeLessThanOrEqual(width);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
    expect.soft(found, `axe in ${colorScheme}`).toEqual([]);
  }
}

/** `expectAccessibleAt` at 320px, the narrowest supported width. */
export const expectAccessibleAt320 = (page) => expectAccessibleAt(page, 320);
