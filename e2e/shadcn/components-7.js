import { expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const text = (page, value) => page.getByText(value, { exact: true });
const item = (page, name) => page.getByRole("menuitem", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name, exact: true });

/** Loads the page again with a faked clock, so that the replies of the fake transport take no real time. */
async function withClock(page) {
  await page.clock.install();
  await page.reload();
}

/** Advances the clock until `done` holds. */
async function runUntil(page, done) {
  await expect.poll(async () => {
    await page.clock.runFor(1000);
    return done();
  }, { timeout: 15_000, intervals: [50] }).toBe(true);
}

const barFill = (page) => page.locator("#root path.recharts-rectangle").first();
const series = (page, name) => page.getByRole("button", { name: new RegExp(`^${name}`) });

async function pickSeries(page, name, key) {
  await series(page, name).click();
  await expect(series(page, name)).toHaveAttribute("data-active", "true");
  await expect(barFill(page)).toHaveAttribute("fill", `var(--color-${key})`);
}

const code = (page) => page.locator('[data-slot="code-block-content"]');

const scrollerQuestion = /^I'm building a chat for our app/;
const scrollerReplies = [/fighting the user's intent\./, /plain overflow container\./];
const queued = [/^Okay, but when someone sends a new message/, /^And if they've scrolled up/];
const log = (page) => page.getByRole("log");
const reset = (page) => button(page, "Reset conversation");

/** Sends the queued message number `index` and waits for the end of its reply. */
async function send(page, index = 0) {
  await button(page, "Send").click();
  await expect(text(page, queued[index])).toBeVisible();
  await runUntil(page, async () => (await log(page).getByText(scrollerReplies[index]).count()) > 0 && (await reset(page).isEnabled()));
}

async function openFiles(page) {
  await button(page, "Add files").click();
  await expect(item(page, "Add Photos & Files")).toBeVisible();
}

const trigger = {
  thought: "Thought for 5s",
  version: "Ran pnpm --version",
  diff: "Ran git diff --stat HEAD~1 -- package.json pnpm-lock.yaml",
  failed: "Failed to run pnpm install --frozen-lockfile",
  sources: "Used 2 sources",
};
const held = {
  thought: (page) => text(page, /^CI installs with a frozen lockfile/),
  version: (page) => text(page, "10.18.0"),
  diff: (page) => page.getByText(/package\.json \| 2 \+-\s+1 file changed, 1 insertion\(\+\), 1 deletion\(-\)/),
  failed: (page) => text(page, /ERR_PNPM_OUTDATED_LOCKFILE/),
  sources: (page) => page.getByRole("link", { name: /^pnpm install \| pnpm\.io/ }),
};
const answer = (page) => text(page, /^The last commit bumped a version/);

/** The original opens the `git diff` row and closes the others. */
const toggle = (key) => async (page) => {
  const open = key === "diff";
  const expectOpen = async (value) => {
    await expect(button(page, trigger[key])).toHaveAttribute("aria-expanded", String(value));
    await expect(held[key](page)).toBeVisible({ visible: value });
  };
  await expectOpen(open);
  await button(page, trigger[key]).click();
  await expectOpen(!open);
  await button(page, trigger[key]).click();
  await expectOpen(open);
};

/** The links leave the site, so that the test reads where they go and does not follow them. */
const source = (title, href) => async (page) => {
  await button(page, trigger.sources).click();
  const target = link(page, `${title} (opens in a new tab)`);
  await expect(target).toHaveAttribute("href", href);
  await expect(target).toHaveAttribute("target", "_blank");
};

const progress = (page, number) => text(page, `Question ${number} of 3`);
const radio = (page, name) => page.getByRole("radio", { name: new RegExp(`^${name}`) });
const checkbox = (page, name) => page.getByRole("checkbox", { name, exact: true });

async function toSecondQuestion(page) {
  await radio(page, "Tool call timeline").click();
  await button(page, "Next").click();
  await expect(progress(page, 2)).toBeVisible();
}

async function toThirdQuestion(page) {
  await toSecondQuestion(page);
  await checkbox(page, "Progress").click();
  await checkbox(page, "Risks").click();
  await button(page, "Next").click();
  await expect(progress(page, 3)).toBeVisible();
}

async function savePlan(page) {
  await toThirdQuestion(page);
  await radio(page, "Start now").click();
  await button(page, "Save plan").click();
  await expect(text(page, "Agent plan saved")).toBeVisible();
  await expect(text(page, "Direction: tool-calls · Progress signals: progress, risks · Timing: now")).toBeVisible();
}

export default {
  "components/chart": {
    hidden: {
      "7,186": "The original adds up its data to 7,324.",
      "Visitors per day": "The original chart has no name.",
    },
    states: [(page) => expect(text(page, "7,324")).toBeVisible()],
    when: {
      'when "Desktop" is pressed': async (page) => {
        await pickSeries(page, "Mobile", "mobile");
        await pickSeries(page, "Desktop", "desktop");
      },
      'when "Mobile" is pressed': async (page) => {
        await expect(barFill(page)).toHaveAttribute("fill", "var(--color-desktop)");
        await pickSeries(page, "Mobile", "mobile");
      },
    },
  },
  "components/code-block": {
    when: {
      'when "Wrap lines" is pressed': async (page) => {
        const wrap = button(page, "Wrap lines");
        for (const wraps of [false, true, false]) {
          await expect(wrap).toHaveAttribute("aria-pressed", String(wraps));
          await expect(code(page)).toHaveCSS("white-space", wraps ? "pre-wrap" : "pre");
          await wrap.click();
        }
      },
      'when "Download" is pressed': async (page) => {
        const download = page.waitForEvent("download");
        await button(page, "Download").click();
        expect((await download).suggestedFilename()).toBe("route.ts");
      },
      'when "Copy" is pressed': async (page) => {
        await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
        await button(page, "Copy").click();
        await expect(button(page, "Copied")).toBeVisible();
        const copied = await page.evaluate(() => navigator.clipboard.readText());
        expect(copied).toMatch(/^import \{ streamText \} from "ai"\n\nexport async function POST/);
      },
    },
  },
  "components/message": {},
  "components/message-scroller": {
    states: [
      openFiles,
      async (page) => {
        await reset(page).hover();
        await expect(text(page, "Reset")).toBeVisible();
      },
      async (page) => {
        await withClock(page);
        await send(page);
        await expect(button(page, "Send")).toBeEnabled();
        await expect(page.locator('button[data-direction="end"]')).toBeAttached();
      },
      async (page) => {
        await withClock(page);
        for (const reply of [/fighting the user's intent\./, /plain overflow container\./, /Slack or iMessage/, /no ghost focus stops\./]) {
          await button(page, "Send").click();
          await runUntil(page, async () => (await log(page).getByText(reply).count()) > 0 && (await reset(page).isEnabled()));
        }
        await expect(text(page, "No messages queued. Reset the conversation.")).toBeVisible();
      },
    ],
    when: {
      'when "Reset conversation" is pressed': async (page) => {
        await withClock(page);
        await send(page);
        await expect(text(page, "Morning, shadcn!")).toBeHidden();
        await reset(page).click();
        await expect(text(page, "Morning, shadcn!")).toBeVisible();
        await expect(log(page)).toHaveCount(0);
        await expect(text(page, scrollerQuestion)).toBeVisible();
      },
      'when "Reset conversation" is pointed at or focused': async (page) => {
        const tip = text(page, "Reset");
        await expect(tip).toBeHidden();
        await reset(page).hover();
        await expect(tip).toBeVisible();
        await page.reload();
        await expect(reset(page)).toBeVisible();
        await expect(tip).toBeHidden();
        await page.keyboard.press("Tab");
        await expect(reset(page)).toBeFocused();
        await expect(tip).toBeVisible();
      },
      'when "Add files" is pressed': async (page) => {
        await expect(item(page, "Add Photos & Files")).toBeHidden();
        await openFiles(page);
        await page.locator('[aria-haspopup="menu"]').click();
        await expect(item(page, "Add Photos & Files")).toBeHidden();
      },
      'when "Send" is pressed': async (page) => {
        await withClock(page);
        await expect(log(page)).toHaveCount(0);
        await send(page);
        await expect(log(page).getByText(scrollerQuestion)).toBeVisible();
        await expect(text(page, "Morning, shadcn!")).toBeHidden();
      },
      'when "Scroll to end" is pressed': async (page) => {
        await withClock(page);
        await send(page);
        await send(page, 1);
        const viewport = page.locator('[data-slot="message-scroller-viewport"]');
        const toEnd = page.locator('button[data-direction="end"]');
        const below = () => viewport.evaluate((node) => node.scrollHeight - node.scrollTop - node.clientHeight);
        await viewport.hover();
        await page.mouse.wheel(0, -5000);
        await runUntil(page, async () => (await toEnd.getAttribute("data-active")) === "true");
        expect(await below()).toBeGreaterThan(20);
        await toEnd.click();
        await runUntil(page, async () => (await below()) < 10 && (await toEnd.getAttribute("data-active")) === "false");
      },
    },
  },
  "components/trace": {
    states: [async (page) => {
      for (const key of ["thought", "version", "failed", "sources"]) {
        await button(page, trigger[key]).click();
        await expect(held[key](page)).toBeVisible();
      }
      await expect(held.diff(page)).toBeVisible();
    }],
    hidden: {
      "package.json | 2 +-": "The original shows both lines of the output as one block of text.",
      "1 file changed, 1 insertion(+), 1 deletion(-)": "The original shows both lines of the output as one block of text.",
      "pnpm install | pnpm.io": 'The original link adds "(opens in a new tab)" to the title for screen readers.',
      "Continuous Integration | pnpm.io": 'The original link adds "(opens in a new tab)" to the title for screen readers.',
    },
    when: {
      'when "Thought for 5s" is pressed': toggle("thought"),
      'when "Ran pnpm --version" is pressed': toggle("version"),
      'when "Ran git diff --stat HEAD~1 -- package.json pnpm-lock.yaml" is pressed': toggle("diff"),
      'when "Failed to run pnpm install --frozen-lockfile" is pressed': toggle("failed"),
      'when "Used 2 sources" is pressed': toggle("sources"),
      'when "pnpm install | pnpm.io" is pressed': source("pnpm install | pnpm.io", "https://pnpm.io/cli/install#--frozen-lockfile"),
      'when "Continuous Integration | pnpm.io" is pressed': source("Continuous Integration | pnpm.io", "https://pnpm.io/continuous-integration"),
      'when "Replay" is pressed': async (page) => {
        await withClock(page);
        await expect(answer(page)).toBeVisible();
        await button(page, "Replay").click();
        await expect(button(page, "Replay")).toHaveCount(0);
        await expect(answer(page)).toHaveCount(0);
        await runUntil(page, async () => (await button(page, "Replay").count()) === 1);
        await expect(answer(page)).toBeVisible();
        await expect(button(page, trigger.failed)).toBeVisible();
      },
    },
    differs: {
      'when "pnpm install | pnpm.io" is pressed': "The original link opens pnpm.io in a new tab.",
      'when "Continuous Integration | pnpm.io" is pressed': "The original link opens pnpm.io in a new tab.",
    },
  },
  "components/questionnaire": {
    states: [toSecondQuestion, toThirdQuestion, savePlan],
    hidden: {
      Direction: "The original choices have no name of their own; the question names the group.",
      Timing: "The original choices have no name of their own; the question names the group.",
    },
    when: {
      'when "Previous" is pressed': async (page) => {
        await expect(button(page, "Previous")).toBeHidden();
        await toSecondQuestion(page);
        await button(page, "Previous").click();
        await expect(progress(page, 1)).toBeVisible();
        await expect(radio(page, "Tool call timeline")).toBeChecked();
      },
      'when "Skip" or "Next" is pressed': async (page) => {
        await expect(button(page, "Skip")).toBeHidden();
        await toSecondQuestion(page);
        await button(page, "Skip").click();
        await expect(progress(page, 3)).toBeVisible();
      },
    },
  },
};
