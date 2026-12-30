import { expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const text = (page, value) => page.getByText(value, { exact: true });
const option = (page, name) => page.getByRole("option", { name, exact: true });
const radio = (page, name) => page.getByRole("radio", { name, exact: true });

const description = (page) => text(page, "Set the dimensions for the layer.");

async function openPopover(page) {
  await button(page, "Open popover").click();
  await expect(description(page)).toBeVisible();
}

async function openSelect(page) {
  await page.getByRole("combobox").click();
  await expect(option(page, "Pineapple")).toBeVisible();
}

const sheet = (page) => page.getByRole("dialog", { name: "Edit profile" });

async function openSheet(page) {
  await button(page, "Open").click();
  await expect(sheet(page)).toBeVisible();
}

/** Drags the handle at `index` by `x` and `y` px and expects it to have moved that way. */
const drag = (index, x, y) => async (page) => {
  const handle = page.getByRole("separator").nth(index);
  await expect(page.getByRole("separator")).toHaveCount(2);
  const before = await handle.boundingBox();
  const start = { x: before.x + before.width / 2, y: before.y + before.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + x, start.y + y, { steps: 5 });
  await page.mouse.up();
  const axis = x ? "x" : "y";
  await expect.poll(async () => (await handle.boundingBox())[axis] - before[axis]).toBeGreaterThan((x || y) / 2);
};

export default {
  "components/popover": {
    states: [openPopover],
    when: {
      'when "Open popover" is pressed': async (page) => {
        await expect(description(page)).toBeHidden();
        await openPopover(page);
        await button(page, "Open popover").click();
        await expect(description(page)).toBeHidden();
      },
      'when "Width", "Max. width", "Height", or "Max. height" changes': async (page) => {
        await openPopover(page);
        for (const [name, initial] of [["Width", "100%"], ["Max. width", "300px"], ["Height", "25px"], ["Max. height", "none"]]) {
          const field = page.getByLabel(name, { exact: true });
          await expect(field).toHaveValue(initial);
          await field.fill("40px");
          await expect(field).toHaveValue("40px");
        }
      },
    },
  },
  "components/progress": {
    states: [async (page) => {
      await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "66");
    }],
    hidden: { "Task progress": "The original progress bar has no name." },
  },
  "components/radio-group": {
    hidden: { Density: "The original radio group has no name." },
    when: {
      'when "Density" changes': async (page) => {
        await expect(radio(page, "Comfortable")).toBeChecked();
        await radio(page, "Compact").click();
        await expect(radio(page, "Compact")).toBeChecked();
        await expect(radio(page, "Comfortable")).not.toBeChecked();
        await text(page, "Default").click();
        await expect(radio(page, "Default")).toBeChecked();
      },
    },
  },
  "components/resizable": {
    hidden: {
      "Resize columns": "The original handle has no name.",
      "Resize rows": "The original handle has no name.",
    },
    when: {
      'when "Resize columns" is dragged': drag(0, 60, 0),
      'when "Resize rows" is dragged': drag(1, 0, 40),
    },
  },
  "components/scroll-area": {
    states: [async (page) => {
      const last = text(page, "v1.2.0-beta.1");
      await expect(last).not.toBeInViewport();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport();
      await expect(text(page, "v1.2.0-beta.50")).not.toBeInViewport();
    }],
  },
  "components/select": {
    states: [openSelect],
    when: {
      'when "Fruits" changes': async (page) => {
        const fruit = page.locator('[data-slot="select-value"]');
        await expect(fruit).toHaveText("Select a fruit");
        await openSelect(page);
        await option(page, "Banana").click();
        await expect(option(page, "Banana")).toBeHidden();
        await expect(fruit).toHaveText("Banana");
      },
    },
  },
  "components/separator": {},
  "components/sheet": {
    states: [openSheet],
    when: {
      'when "Open" is pressed': async (page) => {
        await expect(sheet(page)).toBeHidden();
        await openSheet(page);
      },
      'when "Close" is pressed': async (page) => {
        for (const index of [0, 1]) {
          await openSheet(page);
          await expect(button(page, "Close")).toHaveCount(2);
          await button(page, "Close").nth(index).click();
          await expect(sheet(page)).toBeHidden();
        }
      },
    },
  },
  "components/skeleton": {},
  "components/slider": {
    hidden: { Amount: "The original slider has no name." },
    when: {
      'when "Amount" changes': async (page) => {
        const amount = page.getByRole("slider");
        const thumb = page.locator('[data-slot="slider-thumb"]');
        await expect(amount).toHaveValue("75");
        await amount.focus();
        await amount.press("ArrowRight");
        await expect(amount).toHaveValue("76");
        const before = await thumb.boundingBox();
        await amount.press("End");
        await expect(amount).toHaveValue("100");
        await expect.poll(async () => (await thumb.boundingBox()).x).toBeGreaterThan(before.x);
      },
    },
  },
};
