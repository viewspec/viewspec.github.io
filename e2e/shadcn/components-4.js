import { expect } from "@playwright/test";
import { expectBackFrom } from "../screen.js";

const text = (page, value) => page.getByText(value, { exact: true });
const item = (page, name) => page.getByRole("menuitem", { name, exact: true });
/** An item that shows a shortcut beside its text, so that its name holds both. */
const shortcutItem = (page, label) => page.getByRole("menuitem", { name: new RegExp(`^${label.replaceAll(".", "\\.")}`) });
const link = (page, name) => page.getByRole("link", { name });

const trigger = (page, name) => page.locator('[data-slot="menubar-trigger"]').filter({ hasText: new RegExp(`^${name}$`) });

async function openMenu(page, name) {
  await trigger(page, name).click();
  await expect(page.getByRole("menu")).toBeVisible();
}

/** Opens each menu by its trigger, presses it again to close it, then moves from one open menu to another. */
const toggleMenu = (name, holds) => async (page) => {
  const content = holds(page);
  await expect(content).toBeHidden();
  await openMenu(page, name);
  await expect(content).toBeVisible();
  await trigger(page, name).click();
  await expect(content).toBeHidden();
  const other = name === "File" ? "Edit" : "File";
  await openMenu(page, other);
  await trigger(page, name).hover();
  await expect(content).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(1);
};

async function openSub(page, menu, sub, held) {
  await openMenu(page, menu);
  await item(page, sub).hover();
  await expect(item(page, held)).toBeVisible();
}

const pointedOrPressed = (menu, sub, held) => async (page) => {
  await openMenu(page, menu);
  await expect(item(page, held)).toBeHidden();
  await item(page, sub).hover();
  await expect(item(page, held)).toBeVisible();
  await page.reload();
  await openMenu(page, menu);
  await item(page, sub).click();
  await expect(item(page, held)).toBeVisible();
};

const shortcutReason = "The original item holds this text and its shortcut in one element; a state finds the item by its role.";

const statuses = ["Select status", "Todo", "In Progress", "Done", "Cancelled"];
const nativeReason = "The platform draws the native list; a state checks the options of the select.";

async function openPanel(page, name, held) {
  const box = await page.getByRole("button", { name }).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  await expect(link(page, held)).toBeVisible();
}

const openStarted = (page) => openPanel(page, "Getting started", /^Introduction/);
const openComponents = (page) => openPanel(page, "Components", /^Alert Dialog/);

/** Presses a link of an open panel and expects the next screen of the same name, then goes `Back`. */
const leadsTo = (open, name) => async (page) => {
  await open(page);
  await link(page, new RegExp(`^${name}`)).click();
  await expectBackFrom(page, name, page.getByRole("button", { name: "Getting started" }));
};

const panelLinks = [
  ["Installation", openStarted],
  ["Typography", openStarted],
  ["Alert Dialog", openComponents],
  ["Hover Card", openComponents],
  ["Progress", openComponents],
  ["Scroll-area", openComponents],
  ["Tabs", openComponents],
  ["Tooltip", openComponents],
];

export default {
  "components/input-group": {
    hidden: { Search: "The original field has only its placeholder." },
    when: {
      'when "Search" changes': async (page) => {
        const search = page.getByPlaceholder("Search...");
        await expect(search).toHaveValue("");
        await search.pressSequentially("button");
        await expect(search).toHaveValue("button");
      },
    },
  },
  "components/input-otp": {
    hidden: { "One-time password": "The original field has no name." },
    when: {
      'when "One-time password" changes': async (page) => {
        const password = page.getByRole("textbox");
        const slots = page.locator('[data-slot="input-otp-slot"]');
        await expect(password).toHaveValue("123456");
        await expect(slots).toHaveText(["1", "2", "3", "4", "5", "6"]);
        await password.focus();
        await password.press("Backspace");
        await expect(password).toHaveValue("12345");
        await password.press("9");
        await expect(password).toHaveValue("123459");
        await expect(slots).toHaveText(["1", "2", "3", "4", "5", "9"]);
      },
    },
  },
  "components/item": {},
  "components/kbd": {},
  "components/label": {
    when: {
      'when "Accept terms and conditions" changes': async (page) => {
        const terms = page.getByRole("checkbox", { name: "Accept terms and conditions", exact: true });
        await expect(terms).not.toBeChecked();
        await terms.click();
        await expect(terms).toBeChecked();
        await text(page, "Accept terms and conditions").click();
        await expect(terms).not.toBeChecked();
      },
    },
  },
  "components/marker": {},
  "components/menubar": {
    states: [
      async (page) => {
        await openMenu(page, "File");
        for (const label of ["New Tab", "New Window", "Print..."]) await expect(shortcutItem(page, label)).toBeVisible();
        await expect(item(page, "New Incognito Window")).toBeDisabled();
      },
      (page) => openSub(page, "File", "Share", "Email link"),
      async (page) => {
        await openMenu(page, "Edit");
        for (const label of ["Undo", "Redo"]) await expect(shortcutItem(page, label)).toBeVisible();
      },
      (page) => openSub(page, "Edit", "Find", "Search the web"),
      async (page) => {
        await openMenu(page, "View");
        for (const label of ["Reload", "Force Reload"]) await expect(shortcutItem(page, label)).toBeVisible();
        await expect(shortcutItem(page, "Force Reload")).toBeDisabled();
        await expect(page.getByRole("menuitemcheckbox", { name: "Full URLs" })).toBeChecked();
      },
      async (page) => {
        await openMenu(page, "Profiles");
        await expect(page.getByRole("menuitemradio", { name: "Benoit" })).toBeChecked();
      },
    ],
    hidden: {
      Profile: "The original radio group has no name.",
      "New Tab": shortcutReason,
      "New Window": shortcutReason,
      "Print...": shortcutReason,
      Undo: shortcutReason,
      Redo: shortcutReason,
      Reload: shortcutReason,
      "Force Reload": shortcutReason,
    },
    when: {
      'when "File" is pressed': toggleMenu("File", (page) => item(page, "New Incognito Window")),
      'when "Edit" is pressed': toggleMenu("Edit", (page) => item(page, "Paste")),
      'when "View" is pressed': toggleMenu("View", (page) => item(page, "Toggle Fullscreen")),
      'when "Profiles" is pressed': toggleMenu("Profiles", (page) => item(page, "Add Profile...")),
      'when "Share" is pointed at or pressed': pointedOrPressed("File", "Share", "Email link"),
      'when "Find" is pointed at or pressed': pointedOrPressed("Edit", "Find", "Find Next"),
    },
  },
  "components/native-select": {
    states: [async (page) => {
      await expect(page.getByRole("combobox").locator("option")).toHaveText(statuses);
    }],
    hidden: {
      Status: "The original select has no name.",
      ...Object.fromEntries(statuses.map((status) => [status, nativeReason])),
    },
    when: {
      'when "Status" changes': async (page) => {
        const status = page.getByRole("combobox");
        await expect(status).toHaveValue("");
        await status.selectOption({ label: "Done" });
        await expect(status).toHaveValue("done");
      },
    },
  },
  "components/navigation-menu": {
    states: [openStarted, openComponents],
    when: {
      'when "Getting started" is pointed at or pressed': async (page) => {
        const held = link(page, /^Introduction/);
        await expect(held).toBeHidden();
        await openStarted(page);
        await page.reload();
        await page.getByRole("button", { name: "Getting started" }).click();
        await expect(held).toBeVisible();
      },
      'when "Components" is pointed at or pressed': async (page) => {
        const held = link(page, /^Alert Dialog/);
        await expect(held).toBeHidden();
        await openStarted(page);
        await openComponents(page);
        await expect(link(page, /^Introduction/)).toBeHidden();
        await page.reload();
        await page.getByRole("button", { name: "Components" }).click();
        await expect(held).toBeVisible();
      },
      'when "Docs" or "Introduction" is pressed': async (page) => {
        await link(page, "Docs").click();
        await expectBackFrom(page, "Docs", link(page, "Docs"));
        await openStarted(page);
        await link(page, /^Introduction/).click();
        await expectBackFrom(page, "Docs", link(page, "Docs"));
      },
      ...Object.fromEntries(panelLinks.map(([name, open]) => [`when "${name}" is pressed`, leadsTo(open, name)])),
    },
  },
  "components/pagination": {
    states: [async (page) => {
      await expect(page.getByRole("button", { name: "2", exact: true })).toHaveAttribute("aria-current", "page");
      await expect(text(page, "More pages")).toBeAttached();
    }],
    hidden: { "…": "The original draws the ellipsis as an icon, read as \"More pages\"." },
  },
};
