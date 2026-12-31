import { expect } from "@playwright/test";
import { expectStaysOpen } from "../screen.js";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const item = (page, name) => page.getByRole("menuitem", { name, exact: true });
const dialog = (page) => page.getByRole("alertdialog", { name: "Allow accessory to connect?" });

async function openMenu(page, name, held) {
  await button(page, name).click();
  await expect(item(page, held)).toBeVisible();
}

/** Presses the trigger of a menu twice: it opens, then closes. */
const toggleMenu = (name, held) => async (page) => {
  await expect(item(page, held)).toBeHidden();
  await openMenu(page, name, held);
  await page.locator('#root [aria-haspopup="menu"]').click();
  await expect(item(page, held)).toBeHidden();
};

async function openDialog(page) {
  await button(page, "Alert Dialog").click();
  await expect(dialog(page)).toBeVisible();
}

const type = (placeholder) => async (page) => {
  const field = page.getByPlaceholder(placeholder, { exact: true });
  await expect(field).toHaveValue("");
  await field.pressSequentially("Ada");
  await expect(field).toHaveValue("Ada");
};

/** Presses an on control twice: off, then on again. */
const flip = (role, name) => async (page) => {
  const control = page.getByRole(role, { name, exact: true });
  await expect(control).toBeChecked();
  await control.click();
  await expect(control).not.toBeChecked();
  await control.click();
  await expect(control).toBeChecked();
};

export default {
  "cards/payments": {
    states: [(page) => openMenu(page, "Account options", "Profile")],
    when: {
      'when "Account options" is pressed': toggleMenu("Account options", "Profile"),
    },
  },
  "cards/payout-threshold": {
    states: [async (page) => {
      await page.getByLabel("Preferred Currency", { exact: true }).click();
      await expect(page.getByRole("option", { name: "JPY — Japanese Yen", exact: true })).toBeVisible();
    }],
  },
  "cards/power-usage": {},
  "cards/qr-connect": {},
  "cards/savings-targets": {
    hidden: { "Savings goals": "The original list has no name." },
  },
  "cards/sidebar-nav": {},
  "cards/ui-elements": {
    states: [openDialog, (page) => openMenu(page, "Open quick actions", "Delete Conversation")],
    when: {
      'when "Name" changes': type("Name"),
      'when "Message" changes': type("Message"),
      'when "Fruit preference" changes': async (page) => {
        const apple = page.getByRole("radio", { name: "Apple", exact: true });
        const banana = page.getByRole("radio", { name: "Banana", exact: true });
        await expect(apple).toBeChecked();
        await banana.click();
        await expect(banana).toBeChecked();
        await expect(apple).not.toBeChecked();
      },
      'when "Enable email alerts" changes': flip("checkbox", "Enable email alerts"),
      'when "Enable compact notifications" changes': flip("switch", "Enable compact notifications"),
      'when "Alert Dialog" is pressed': async (page) => {
        await expect(dialog(page)).toBeHidden();
        await openDialog(page);
      },
      'when "Don\'t allow" is pressed': async (page) => {
        await openDialog(page);
        await button(page, "Don't allow").click();
        await expect(dialog(page)).toBeHidden();
      },
      'when "Allow" is pressed': async (page) => {
        await openDialog(page);
        await button(page, "Allow").click();
        await expectStaysOpen(dialog(page));
      },
      'when "Open quick actions" is pressed': toggleMenu("Open quick actions", "Delete Conversation"),
    },
    differs: {
      'when "Allow" is pressed': "In the original, Allow is a plain button (AlertDialogAction) and the dialog stays open.",
    },
  },
};
