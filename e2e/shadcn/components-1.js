import { expect } from "@playwright/test";
import { expectStaysOpen } from "../screen.js";

const button = (page, name) => page.getByRole("button", { name, exact: true });

const shipping = ["What are your shipping options?", /We offer standard/];
const returns = ["What is your return policy?", /Returns accepted within 30 days/];
const support = ["How can I contact customer support?", /Reach us via email/];

async function expectSection(page, [name, answer], open) {
  await expect(button(page, name)).toHaveAttribute("aria-expanded", String(open));
  await expect(page.getByText(answer)).toBeVisible({ visible: open });
}

/** Presses a closed section while another is open: it opens, the others close, and pressing again closes it. */
async function pressClosed(page, target, open, other) {
  await button(page, target[0]).click();
  await expectSection(page, target, true);
  await expectSection(page, open, false);
  await expectSection(page, other, false);
  await button(page, target[0]).click();
  await expectSection(page, target, false);
}

const openSection = (section) => async (page) => {
  await button(page, section[0]).click();
  await expectSection(page, section, true);
};

const alertDialog = (page) => page.getByRole("alertdialog", { name: "Are you absolutely sure?" });

async function showDialog(page) {
  await button(page, "Show Dialog").click();
  await expect(alertDialog(page)).toBeVisible();
}

export default {
  "components/accordion": {
    states: [openSection(returns), openSection(support)],
    when: {
      'when "What are your shipping options?" is pressed': async (page) => {
        await expectSection(page, shipping, true);
        await button(page, shipping[0]).click();
        await expectSection(page, shipping, false);
        await openSection(returns)(page);
        await pressClosed(page, shipping, returns, support);
      },
      'when "What is your return policy?" is pressed': (page) => pressClosed(page, returns, shipping, support),
      'when "How can I contact customer support?" is pressed': (page) => pressClosed(page, support, shipping, returns),
    },
  },
  "components/alert": {},
  "components/alert-dialog": {
    states: [showDialog],
    when: {
      'when "Show Dialog" is pressed': async (page) => {
        await expect(alertDialog(page)).toBeHidden();
        await showDialog(page);
      },
      'when "Cancel" is pressed': async (page) => {
        await showDialog(page);
        await button(page, "Cancel").click();
        await expect(alertDialog(page)).toBeHidden();
      },
      'when "Continue" is pressed': async (page) => {
        await showDialog(page);
        await button(page, "Continue").click();
        await expectStaysOpen(alertDialog(page));
      },
    },
    differs: {
      'when "Continue" is pressed': "In the original, Continue is a plain button (AlertDialogAction) and the dialog stays open.",
    },
  },
  "components/aspect-ratio": {},
  "components/attachment": {},
  "components/avatar": {},
  "components/badge": {},
  "components/breadcrumb": {
    states: [async (page) => {
      await button(page, "Toggle menu").click();
      await expect(page.getByRole("menuitem", { name: "Documentation" })).toBeVisible();
    }],
    hidden: { "Hidden pages": "The original menu has no name of its own." },
    when: {
      'when "Toggle menu" is pressed': async (page) => {
        const item = page.getByRole("menuitem", { name: "Themes" });
        await expect(item).toBeHidden();
        await button(page, "Toggle menu").click();
        await expect(item).toBeVisible();
        await page.locator('[aria-haspopup="menu"]').click();
        await expect(item).toBeHidden();
      },
    },
  },
  "components/bubble": {},
  "components/button": {},
};
