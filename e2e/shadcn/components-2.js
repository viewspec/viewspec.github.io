import { expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const text = (page, value) => page.getByText(value, { exact: true });
const item = (page, name) => page.getByRole("menuitem", { name, exact: true });
/** The name of this item holds its shortcut. */
const reload = (page) => item(page, "Reload ⌘R");
const radio = (page, name) => page.getByRole("menuitemradio", { name, exact: true });
const option = (page, name) => page.getByRole("option", { name, exact: true });

async function openOptions(page) {
  await button(page, "More Options").click();
  await expect(item(page, "Mark as Read")).toBeVisible();
}

async function openLabels(page) {
  await openOptions(page);
  await item(page, "Label As...").hover();
  await expect(radio(page, "Personal")).toBeVisible();
}

async function toggleDetails(page) {
  await button(page, "Toggle details").click();
  await expect(text(page, "Shipping address")).toBeVisible();
}

const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];
const framework = (page) => page.getByPlaceholder("Select a framework");
/** The original trigger has no accessible name; it is the only button beside the field. */
const showFrameworks = (page) => page.locator("#root button").first();

async function openFrameworks(page) {
  await showFrameworks(page).click();
  await expect(option(page, "Astro")).toBeVisible();
}

const command = (page) => page.getByPlaceholder("Type a command or search...");

/** Makes the pointer coarse, as on a phone, and returns the session that sends touches. */
async function asTouch(page) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  return session;
}

async function longPress(page, session, target, opened) {
  const box = await target.boundingBox();
  const touchPoints = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
  await expect(opened).toBeVisible();
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function openContextMenu(page) {
  await text(page, "Right click here").click({ button: "right" });
  await expect(reload(page)).toBeVisible();
}

export default {
  "components/button-group": {
    states: [openOptions, openLabels],
    hidden: { Label: "The original radio group has no name." },
    when: {
      'when "More Options" is pressed': async (page) => {
        await expect(item(page, "Mark as Read")).toBeHidden();
        await openOptions(page);
        await page.locator('#root [aria-haspopup="menu"]').click();
        await expect(item(page, "Mark as Read")).toBeHidden();
      },
      'when "Label As..." is pointed at or pressed': async (page) => {
        await openLabels(page);
        await page.reload();
        await openOptions(page);
        await expect(radio(page, "Personal")).toBeHidden();
        await item(page, "Label As...").click();
        await expect(radio(page, "Personal")).toBeVisible();
      },
      'when "Label" changes': async (page) => {
        await openLabels(page);
        await expect(radio(page, "Personal")).toBeChecked();
        await radio(page, "Work").click();
        await expect(radio(page, "Work")).toBeChecked();
        await expect(radio(page, "Personal")).not.toBeChecked();
        await expect(item(page, "Mark as Read")).toBeVisible();
      },
    },
    differs: { 'when "Label" changes': "The original radio items do not close their menus when picked." },
  },
  "components/calendar": {
    hidden: { Date: "The original calendar has no name; its grid is named by the month." },
    when: {
      'when "Date" changes': async (page) => {
        await page.clock.setFixedTime(new Date("2026-06-10T12:00:00"));
        await page.reload();
        const day = page.getByRole("grid").locator("td").filter({ hasText: /^15$/ });
        await expect(day).not.toHaveAttribute("aria-selected", "true");
        await day.getByRole("button").click();
        await expect(day).toHaveAttribute("aria-selected", "true");
      },
    },
  },
  "components/card": {},
  "components/carousel": {
    when: {
      'when "Previous slide" is pressed': async (page) => {
        await button(page, "Next slide").click();
        await expect(text(page, "1")).not.toBeInViewport();
        await button(page, "Previous slide").click();
        await expect(text(page, "1")).toBeInViewport();
        await expect(text(page, "2")).not.toBeInViewport();
      },
      'when "Next slide" is pressed': async (page) => {
        await expect(text(page, "1")).toBeInViewport();
        await expect(text(page, "2")).not.toBeInViewport();
        await button(page, "Next slide").click();
        await expect(text(page, "2")).toBeInViewport();
        await expect(text(page, "1")).not.toBeInViewport();
      },
    },
  },
  "components/checkbox": {
    hidden: {
      "Accept terms and conditions, with details": "The original labels this checkbox \"Accept terms and conditions\" and puts the details below.",
      "Enable notifications, with details": "The original labels this checkbox \"Enable notifications\" and puts the details below.",
    },
    when: {
      'when "Accept terms and conditions", "Accept terms and conditions, with details", "Enable notifications", or "Enable notifications, with details" changes': async (page) => {
        const boxes = page.getByRole("checkbox");
        await expect(boxes).toHaveCount(4);
        for (const [index, checked] of [[0, false], [1, true], [3, false]]) {
          await expect(boxes.nth(index)).toBeChecked({ checked });
          await boxes.nth(index).click();
          await expect(boxes.nth(index)).toBeChecked({ checked: !checked });
        }
        await expect(boxes.nth(2)).toBeDisabled();
      },
    },
    differs: {
      'when "Accept terms and conditions", "Accept terms and conditions, with details", "Enable notifications", or "Enable notifications, with details" changes':
        "The original disables the first \"Enable notifications\" checkbox, so it never changes.",
    },
  },
  "components/collapsible": {
    states: [toggleDetails],
    hidden: { "Order details": "The original collapsible content has no name." },
    when: {
      'when "Toggle details" is pressed': async (page) => {
        await expect(text(page, "Shipping address")).toBeHidden();
        await toggleDetails(page);
        await button(page, "Toggle details").click();
        await expect(text(page, "Shipping address")).toBeHidden();
      },
    },
  },
  "components/combobox": {
    states: [
      openFrameworks,
      async (page) => {
        await framework(page).fill("zzzz");
        await expect(text(page, "No items found.")).toBeVisible();
      },
    ],
    hidden: {
      Framework: "The original field has only its placeholder.",
      "Show frameworks": "The original trigger button has no accessible name.",
      Frameworks: "The original popup has no name.",
      "Matching frameworks": "The original list has no name.",
    },
    when: {
      'when "Framework" changes': async (page) => {
        await expect(option(page, "SvelteKit")).toBeHidden();
        await framework(page).pressSequentially("Sv");
        await expect(framework(page)).toHaveValue("Sv");
        await expect(option(page, "SvelteKit")).toBeVisible();
        await expect(option(page, "Remix")).toHaveCount(0);
      },
      'when "Show frameworks" is pressed': async (page) => {
        await expect(option(page, "Astro")).toBeHidden();
        await openFrameworks(page);
        await showFrameworks(page).click();
        await expect(option(page, "Astro")).toBeHidden();
      },
      'when "Next.js", "SvelteKit", "Nuxt.js", "Remix", or "Astro" is pressed': async (page) => {
        for (const name of frameworks) {
          await openFrameworks(page);
          await option(page, name).click();
          await expect(framework(page)).toHaveValue(name);
          await expect(option(page, name)).toBeHidden();
        }
      },
    },
  },
  "components/command": {
    states: [async (page) => {
      await command(page).fill("zzzz");
      await expect(text(page, "No results found.")).toBeVisible();
    }],
    hidden: { Command: "The original search field has only its placeholder." },
    when: {
      'when "Command" changes': async (page) => {
        await expect(text(page, "Calendar")).toBeVisible();
        await command(page).fill("bill");
        await expect(text(page, "Billing")).toBeVisible();
        await expect(text(page, "Calendar")).toBeHidden();
      },
    },
  },
  "components/context-menu": {
    states: [
      openContextMenu,
      async (page) => {
        await openContextMenu(page);
        await text(page, "More Tools").hover();
        await expect(text(page, "Save Page...")).toBeVisible();
      },
      async (page) => {
        await asTouch(page);
        await expect(text(page, "Long press here")).toBeVisible();
      },
    ],
    hidden: { "Page actions": "The original menu has no name." },
    when: {
      'when "Right click here" is secondary-pressed or long-pressed': async (page) => {
        await expect(reload(page)).toBeHidden();
        await openContextMenu(page);
        await page.keyboard.press("Escape");
        await expect(reload(page)).toBeHidden();
        const session = await asTouch(page);
        await longPress(page, session, text(page, "Long press here"), reload(page));
      },
      'when "Long press here" is long-pressed': async (page) => {
        const session = await asTouch(page);
        await expect(reload(page)).toBeHidden();
        await longPress(page, session, text(page, "Long press here"), reload(page));
      },
      'when "More Tools" is pointed at or pressed': async (page) => {
        await openContextMenu(page);
        await expect(text(page, "Save Page...")).toBeHidden();
        await text(page, "More Tools").hover();
        await expect(text(page, "Save Page...")).toBeVisible();
        await page.reload();
        await openContextMenu(page);
        await text(page, "More Tools").click();
        await expect(text(page, "Save Page...")).toBeVisible();
      },
    },
  },
};
