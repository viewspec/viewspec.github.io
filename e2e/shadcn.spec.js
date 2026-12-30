import { readdirSync } from "node:fs";
import { expect, test as base } from "@playwright/test";
import { examples } from "./gallery.js";
import { openScreen, shownAs, vlTexts } from "./screen.js";

/** The runner of every `components/` and `cards/` screen. Each module of `shadcn/` adds `{ states, hidden, when }` per example. */
const data = {};
for (const file of readdirSync(new URL("./shadcn/", import.meta.url)).filter((name) => name.endsWith(".js"))) {
  Object.assign(data, (await import(`./shadcn/${file}`)).default);
}

const test = base.extend({
  noErrors: [async ({ page }, use) => {
    const errors = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));
    await use();
    expect(errors, "console and page errors").toEqual([]);
  }, { auto: true }],
});

async function openReady(page, id) {
  await openScreen(page, id);
  await expect(page.locator("#root > *").first()).toBeAttached();
  await page.waitForLoadState("networkidle");
}

async function notShown(page, texts) {
  const counts = await Promise.all(texts.map((text) => shownAs(page, text).count()));
  return texts.filter((_, index) => counts[index] === 0);
}

for (const { id } of examples.filter(({ group }) => group === "components" || group === "cards")) {
  const { states = [], hidden = {}, when = {} } = data[id] ?? {};

  test(`${id}: every .vl text is on the screen`, async ({ page }) => {
    const texts = vlTexts(id);
    expect(Object.keys(hidden).filter((text) => !texts.includes(text)), "hidden texts that the .vl does not hold").toEqual([]);
    let missing = texts.filter((text) => !(text in hidden));
    for (const state of [async () => {}, ...states]) {
      await openReady(page, id);
      await state(page);
      missing = await notShown(page, missing);
    }
    expect(missing, "texts that no state shows").toEqual([]);
  });

  for (const [line, step] of Object.entries(when)) {
    test(`${id}: ${line}`, async ({ page }) => {
      await openReady(page, id);
      if (typeof step === "function") await step(page);
    });
  }
}
