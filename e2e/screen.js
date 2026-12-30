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

/** Presses `trigger` from the keyboard, with the pointer out of the way, so that pointing at it cannot be what shows `held`. */
export async function pressUnpointed(page, trigger, held) {
  await page.mouse.move(0, 0);
  await trigger.focus();
  await expect(held).toBeHidden();
  await trigger.press("Enter");
  await expect(held).toBeVisible();
}

/** A popup that is closing stays visible while its exit animation runs, so an open one is told apart by its state attribute. */
export async function expectStaysOpen(popup) {
  await expect(popup).toHaveAttribute("data-open", "");
  await expect(popup).toBeVisible();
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

/** A menu item's name is its label followed by its keyboard shortcut, such as `Back ⌘[`. */
const menuItemRoles = ["menuitem", "menuitemcheckbox", "menuitemradio"];
const withShortcut = (label) => new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[⇧⌘⌥⌃]+\\+?\\S$`);

/** The visible elements that show `text` now, as visible text or as an accessible name. */
export function shownAs(page, text) {
  const exact = { exact: true };
  const named = namedRoles.reduce(
    (locator, role) => locator.or(page.getByRole(role, { name: text, exact: true })),
    page.getByText(text, exact).or(page.getByLabel(text, exact)).or(page.getByPlaceholder(text, exact)).or(page.getByAltText(text, exact)),
  );
  return menuItemRoles.reduce((locator, role) => locator.or(page.getByRole(role, { name: withShortcut(text) })), named).filter({ visible: true });
}

/** Expects each text to be on the screen now, as visible text or as an accessible name. */
export async function expectShown(page, texts) {
  for (const text of texts) await expect.soft(shownAs(page, text).first(), `"${text}" on the screen`).toBeVisible();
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

/** Expects, in light and dark at `width` px wide, no horizontal overflow of the page, then runs `check` in that theme. */
export async function expectFitsAt(page, width, check = async () => {}) {
  await page.setViewportSize({ width, height: 720 });
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running" || !(animation.timeline instanceof DocumentTimeline) || animation.effect.getComputedTiming().endTime === Infinity));
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(scrollWidth, `page width at ${width}px in ${colorScheme}`).toBeLessThanOrEqual(width);
    await check(colorScheme);
  }
}

/** `expectFitsAt` with zero axe violations in both themes. */
export const expectAccessibleAt = (page, width) =>
  expectFitsAt(page, width, async (colorScheme) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
    expect.soft(found, `axe at ${width}px in ${colorScheme}`).toEqual([]);
  });

/** `expectAccessibleAt` at 320px, the narrowest supported width. */
export const expectAccessibleAt320 = (page) => expectAccessibleAt(page, 320);
