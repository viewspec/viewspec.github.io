import { expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const text = (page, value) => page.getByText(value, { exact: true });
const item = (page, name) => page.getByRole("menuitem", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name, exact: true });

const tabs = {
  Overview: "You have 12 active projects and 3 pending tasks.",
  Analytics: "Page views are up 25% compared to last month.",
  Reports: "You have 5 reports ready and available to export.",
  Settings: "Configure notifications, security, and themes.",
};

async function openTab(page, name) {
  await page.getByRole("tab", { name, exact: true }).click();
  await expect(text(page, tabs[name])).toBeVisible();
}

const pressTab = (name) => async (page) => {
  const other = name === "Overview" ? "Analytics" : "Overview";
  await openTab(page, other);
  await expect(text(page, tabs[name])).toBeHidden();
  await openTab(page, name);
  await expect(text(page, tabs[other])).toBeHidden();
};

async function showToast(page) {
  await button(page, "Show Toast").click();
  await expect(text(page, "Event has been created")).toBeVisible();
}

const pressToggle = (name) => async (page) => {
  const toggle = button(page, name);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
};

const teamTrigger = (page) => page.locator('[data-slot="sidebar-header"] button');
const accountTrigger = (page) => page.locator('[data-slot="sidebar-footer"] button');
const projectActions = (page) => page.locator('[data-sidebar="menu-action"]');
/** A team's item shows its shortcut beside its name, so that its accessible name holds both. */
const team = (page, name) => page.getByRole("menuitem", { name: new RegExp(`^${name.replace(".", "\\.")}`) });

async function openMenu(page, trigger, held) {
  await trigger.click();
  await expect(item(page, held)).toBeVisible();
}

const openTeams = (page) => openMenu(page, teamTrigger(page), "Add team");

async function pickTeam(page, name, plan) {
  await openTeams(page);
  await team(page, name).click();
  await expect(item(page, "Add team")).toBeHidden();
  await expect(teamTrigger(page)).toContainText(name);
  await expect(teamTrigger(page)).toContainText(plan);
}

/** Presses the trigger of a menu twice: it opens, then closes. */
const toggleMenu = (trigger, held) => async (page) => {
  await expect(item(page, held)).toBeHidden();
  await openMenu(page, trigger(page), held);
  await trigger(page).click();
  await expect(item(page, held)).toBeHidden();
};

const sections = { Playground: "History", Models: "Genesis", Documentation: "Introduction", Settings: "General" };

const toggleSection = (name) => async (page) => {
  const held = link(page, sections[name]);
  const open = name === "Playground";
  await expect(held).toBeVisible({ visible: open });
  await button(page, name).click();
  await expect(held).toBeVisible({ visible: !open });
  await button(page, name).click();
  await expect(held).toBeVisible({ visible: open });
};

export default {
  "components/spinner": {},
  "components/switch": {
    when: {
      'when "Airplane Mode" changes': async (page) => {
        const mode = page.getByRole("switch", { name: "Airplane Mode", exact: true });
        await expect(mode).not.toBeChecked();
        await mode.click();
        await expect(mode).toBeChecked();
        await text(page, "Airplane Mode").click();
        await expect(mode).not.toBeChecked();
      },
    },
  },
  "components/table": {},
  "components/tabs": {
    states: Object.keys(tabs).map((name) => (page) => openTab(page, name)),
    when: Object.fromEntries(Object.keys(tabs).map((name) => [`when Tab "${name}" is pressed`, pressTab(name)])),
  },
  "components/textarea": {
    hidden: { Message: "The original field has only its placeholder." },
    when: {
      'when "Message" changes': async (page) => {
        const message = page.getByPlaceholder("Type your message here.");
        await expect(message).toHaveValue("");
        await message.fill("Hello\nthere");
        await expect(message).toHaveValue("Hello\nthere");
      },
    },
  },
  "components/toast": {
    states: [showToast],
    when: {
      'when "Show Toast" is pressed': async (page) => {
        await expect(text(page, "Event has been created")).toBeHidden();
        await showToast(page);
        await expect(text(page, "Event has been created")).toBeHidden({ timeout: 10_000 });
      },
      'when "Undo" is pressed': async (page) => {
        await showToast(page);
        await button(page, "Undo").click();
        await expect(text(page, "Event has been created")).toBeHidden({ timeout: 2_000 });
      },
    },
  },
  "components/toggle": {
    when: { 'when "Bookmark" is pressed': pressToggle("Toggle bookmark") },
  },
  "components/toggle-group": {
    when: {
      'when "Toggle bold" is pressed': pressToggle("Toggle bold"),
      'when "Toggle italic" is pressed': pressToggle("Toggle italic"),
      'when "Toggle strikethrough" is pressed': pressToggle("Toggle strikethrough"),
    },
  },
  "components/tooltip": {
    states: [async (page) => {
      await button(page, "Hover").hover();
      await expect(text(page, "Add to library")).toBeVisible();
    }],
    when: {
      'when "Hover" is pointed at or focused': async (page) => {
        const tip = text(page, "Add to library");
        await expect(tip).toBeHidden();
        await button(page, "Hover").hover();
        await expect(tip).toBeVisible();
        await page.reload();
        await expect(button(page, "Hover")).toBeVisible();
        await expect(tip).toBeHidden();
        await page.keyboard.press("Tab");
        await expect(button(page, "Hover")).toBeFocused();
        await expect(tip).toBeVisible();
      },
    },
  },
  "components/typography": {
    hidden: { "The kingdom's mood": "The original table has no name." },
  },
  "components/sidebar": {
    states: [
      async (page) => {
        for (const name of ["Models", "Documentation", "Settings"]) {
          await button(page, name).click();
          await expect(link(page, sections[name])).toBeVisible();
        }
      },
      async (page) => {
        await openTeams(page);
        await expect(team(page, "Acme Corp.")).toBeVisible();
        await expect(team(page, "Evil Corp.")).toBeVisible();
      },
      (page) => pickTeam(page, "Acme Corp.", "Startup"),
      (page) => pickTeam(page, "Evil Corp.", "Free"),
      (page) => openMenu(page, projectActions(page).first(), "View Project"),
      (page) => openMenu(page, accountTrigger(page), "Log out"),
    ],
    hidden: {
      Sidebar: "The original sidebar has no name on a wide screen.",
      "Switch team": "The original team button is named by the team and its plan.",
      "More project actions": "The original names these buttons \"More\".",
      "Project actions": "The original menu has no name of its own.",
    },
    when: {
      'when "Toggle Sidebar" is pressed': async (page) => {
        const toggle = page.locator('[data-sidebar="trigger"]');
        await expect(toggle).toHaveAccessibleName("Toggle Sidebar");
        await expect(link(page, "History")).toBeVisible();
        await toggle.click();
        await expect(link(page, "History")).toBeHidden();
        await expect(link(page, "Travel")).toBeHidden();
        await toggle.click();
        await expect(link(page, "History")).toBeVisible();
        await expect(link(page, "Travel")).toBeVisible();
      },
      'when "Switch team" is pressed': toggleMenu(teamTrigger, "Add team"),
      'when Button "Acme Inc", "Acme Corp.", or "Evil Corp." is pressed': async (page) => {
        await expect(teamTrigger(page)).toContainText("Acme Inc");
        await pickTeam(page, "Acme Corp.", "Startup");
        await pickTeam(page, "Evil Corp.", "Free");
        await pickTeam(page, "Acme Inc", "Enterprise");
      },
      ...Object.fromEntries(Object.keys(sections).map((name) => [`when Section "${name}" is pressed`, toggleSection(name)])),
      'when "More project actions" is pressed': async (page) => {
        await expect(projectActions(page)).toHaveCount(3);
        for (const index of [0, 1, 2]) {
          await openMenu(page, projectActions(page).nth(index), "Delete Project");
          await projectActions(page).nth(index).click();
          await expect(item(page, "Delete Project")).toBeHidden();
        }
      },
      'when Button "shadcn" is pressed': toggleMenu(accountTrigger, "Log out"),
    },
    differs: {
      'when "Toggle Sidebar" is pressed': "The original sidebar collapses to its icons and does not leave the screen.",
    },
  },
};
