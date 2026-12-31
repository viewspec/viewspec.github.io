import { expect } from "@playwright/test";
import { pressUnpointed } from "../screen.js";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const text = (page, value) => page.getByText(value, { exact: true });
const item = (page, name) => page.getByRole("menuitem", { name, exact: true });
const column = (page, name) => page.locator("th").filter({ hasText: new RegExp(`^${name}$`) });
const rows = (page) => page.getByRole("row");
const selected = (page, count) => text(page, `${count} of 5 row(s) selected.`);
const filter = (page) => page.getByPlaceholder("Filter emails...");

async function openColumns(page) {
  await button(page, "Columns").click();
  await expect(page.getByRole("menuitemcheckbox", { name: "status", exact: true })).toBeVisible();
}

async function openActions(page) {
  await button(page, "Open menu").first().click();
  await expect(item(page, "Copy payment ID")).toBeVisible();
}

/** The original has five payments on one page. */
const onOnePage = (name) => async (page) => {
  await expect(button(page, name)).toBeDisabled();
};

/** Picks a fixed day, so that the month on the screen does not change with the date of the run. */
async function inJune2026(page) {
  await page.clock.setFixedTime(new Date("2026-06-10T12:00:00"));
  await page.reload();
}

const pickerTrigger = (page) => page.locator("#root button").first();

async function openCalendar(page) {
  await pickerTrigger(page).click();
  await expect(page.getByRole("grid")).toBeVisible();
}

const dialog = (page, name) => page.getByRole("dialog", { name });

async function openDialog(page, trigger, name) {
  await button(page, trigger).click();
  await expect(dialog(page, name)).toBeVisible();
}

const openProfile = (page) => openDialog(page, "Open Dialog", "Edit profile");
const openGoal = (page) => openDialog(page, "Open Drawer", "Move Goal");

/** Presses `name` in the drawer and expects the goal to go from 350 to `goal`. */
const adjust = (name, goal) => async (page) => {
  await openGoal(page);
  await expect(text(page, "350")).toBeVisible();
  await button(page, name).click();
  await expect(text(page, goal)).toBeVisible();
  await expect(text(page, "350")).toHaveCount(0);
};

async function openAccount(page) {
  await button(page, "Open").click();
  await expect(item(page, "Team")).toBeVisible();
}

async function openSelect(page, label, last) {
  await page.getByLabel(label, { exact: true }).click();
  await expect(page.getByRole("option", { name: last, exact: true })).toBeVisible();
}

export default {
  "components/data-table": {
    states: [
      openColumns,
      openActions,
      async (page) => {
        await filter(page).fill("zzzz");
        await expect(text(page, "No results.")).toBeVisible();
      },
    ],
    hidden: {
      "Email filter": "The original field has only its placeholder.",
      Payments: "The original table has no name.",
      "Visible columns": "The original columns menu has no name of its own.",
    },
    when: {
      'when "Email filter" changes': async (page) => {
        await expect(rows(page)).toHaveCount(6);
        await filter(page).fill("ken");
        await expect(rows(page)).toHaveCount(2);
        await expect(text(page, "ken99@example.com")).toBeVisible();
      },
      'when "Columns" is pressed': async (page) => {
        const status = page.getByRole("menuitemcheckbox", { name: "status", exact: true });
        await expect(status).toBeHidden();
        await openColumns(page);
        await page.keyboard.press("Escape");
        await expect(status).toBeHidden();
      },
      'when "Email" is pressed': async (page) => {
        await expect(rows(page).nth(1)).toContainText("ken99@example.com");
        await button(page, "Email").click();
        await expect(rows(page).nth(1)).toContainText("Abe45@example.com");
        await button(page, "Email").click();
        await expect(rows(page).nth(1)).toContainText("Silas22@example.com");
      },
      'when "Select all" changes': async (page) => {
        const all = page.getByRole("checkbox", { name: "Select all", exact: true });
        await expect(selected(page, 0)).toBeVisible();
        await all.click();
        await expect(selected(page, 5)).toBeVisible();
        await all.click();
        await expect(selected(page, 0)).toBeVisible();
      },
      'when "Select row" changes': async (page) => {
        const row = page.getByRole("checkbox", { name: "Select row", exact: true }).first();
        await row.click();
        await expect(row).toBeChecked();
        await expect(selected(page, 1)).toBeVisible();
        await row.click();
        await expect(selected(page, 0)).toBeVisible();
      },
      'when "status", "email", or "amount" changes': async (page) => {
        for (const [name, header] of [["status", "Status"], ["email", "Email"], ["amount", "Amount"]]) {
          await expect(column(page, header)).toHaveCount(1);
          await openColumns(page);
          await page.getByRole("menuitemcheckbox", { name, exact: true }).click();
          await expect(column(page, header)).toHaveCount(0);
          await page.keyboard.press("Escape");
          await expect(page.getByRole("menu")).toHaveCount(0);
        }
      },
      'when "Open menu" is pressed': async (page) => {
        await expect(item(page, "Copy payment ID")).toBeHidden();
        await openActions(page);
      },
      'when "Copy payment ID" is pressed': async (page) => {
        await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
        await openActions(page);
        await item(page, "Copy payment ID").click();
        await expect(item(page, "Copy payment ID")).toBeHidden();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("m5gr84i9");
      },
      'when "Previous" is pressed': onOnePage("Previous"),
      'when "Next" is pressed': onOnePage("Next"),
    },
    differs: {
      'when "Previous" is pressed': "The original has one page of payments, so Previous is disabled.",
      'when "Next" is pressed': "The original has one page of payments, so Next is disabled.",
    },
  },
  "components/date-picker": {
    states: [openCalendar],
    hidden: {
      Calendar: "The original popover has no name.",
      Date: "The original calendar has no name; its grid is named by the month.",
    },
    when: {
      'when "Pick a date" is pressed': async (page) => {
        await expect(page.getByRole("grid")).toBeHidden();
        await openCalendar(page);
        await pickerTrigger(page).click();
        await expect(page.getByRole("grid")).toBeHidden();
      },
      'when "Date" changes': async (page) => {
        await inJune2026(page);
        await expect(pickerTrigger(page)).toHaveText("Pick a date");
        await openCalendar(page);
        await page.getByRole("grid").locator("td").filter({ hasText: /^15$/ }).getByRole("button").click();
        await expect(pickerTrigger(page)).toHaveText("June 15th, 2026");
      },
    },
  },
  "components/dialog": {
    states: [openProfile],
    when: {
      'when "Open Dialog" is pressed': async (page) => {
        await expect(dialog(page, "Edit profile")).toBeHidden();
        await openProfile(page);
      },
      'when "Cancel" or "Close" is pressed': async (page) => {
        for (const name of ["Cancel", "Close"]) {
          await openProfile(page);
          await button(page, name).click();
          await expect(dialog(page, "Edit profile")).toBeHidden();
        }
      },
    },
  },
  "components/direction": {},
  "components/drawer": {
    states: [openGoal],
    hidden: { "Goal history": "The original chart has no name." },
    when: {
      'when "Open Drawer" is pressed': async (page) => {
        await expect(dialog(page, "Move Goal")).toBeHidden();
        await openGoal(page);
      },
      'when "Decrease" is pressed': adjust("Decrease", "340"),
      'when "Increase" is pressed': adjust("Increase", "360"),
      'when "Cancel" is pressed': async (page) => {
        await openGoal(page);
        await button(page, "Cancel").click();
        await expect(dialog(page, "Move Goal")).toBeHidden();
      },
    },
  },
  "components/dropdown-menu": {
    states: [
      openAccount,
      async (page) => {
        await openAccount(page);
        await item(page, "Invite users").hover();
        await expect(item(page, "Message")).toBeVisible();
      },
    ],
    when: {
      'when "Open" is pressed': async (page) => {
        await expect(item(page, "Team")).toBeHidden();
        await openAccount(page);
        await page.locator('#root [aria-haspopup="menu"]').click();
        await expect(item(page, "Team")).toBeHidden();
      },
      'when "Invite users" is pointed at or pressed': async (page) => {
        await openAccount(page);
        await expect(item(page, "Message")).toBeHidden();
        await item(page, "Invite users").hover();
        await expect(item(page, "Message")).toBeVisible();
        await page.reload();
        await openAccount(page);
        await pressUnpointed(page, item(page, "Invite users"), item(page, "Message"));
      },
    },
  },
  "components/empty": {},
  "components/field": {
    states: [(page) => openSelect(page, "Month", "12"), (page) => openSelect(page, "Year", "2029")],
  },
  "components/hover-card": {
    states: [async (page) => {
      await button(page, "Hover Here").hover();
      await expect(text(page, "Joined December 2021")).toBeVisible();
    }],
    when: {
      'when "Hover Here" is pointed at or focused': async (page) => {
        const card = text(page, "Joined December 2021");
        await expect(card).toBeHidden();
        await button(page, "Hover Here").hover();
        await expect(card).toBeVisible();
        await page.reload();
        await expect(button(page, "Hover Here")).toBeVisible();
        await expect(card).toBeHidden();
        await page.keyboard.press("Tab");
        await expect(button(page, "Hover Here")).toBeFocused();
        await expect(card).toBeVisible();
      },
    },
  },
  "components/input": {
    when: {
      'when "API Key" changes': async (page) => {
        const field = page.getByLabel("API Key", { exact: true });
        await expect(field).toHaveValue("");
        await field.pressSequentially("sk-test");
        await expect(field).toHaveValue("sk-test");
      },
    },
  },
};
