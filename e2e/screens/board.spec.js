import { expect, test } from "@playwright/test";
import {
  expectAccessibleAt320,
  expectFailed,
  expectRejected,
  expectShown,
  field,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

const title = (page) => field(page, "Task title");
const assignee = (page) => field(page, "Assignee");
const column = (page, name) => page.getByRole("list", { name, exact: true });
const tasks = (page, name) => column(page, name).getByRole("listitem");

async function submit(page, { task = "a".repeat(120), who = "Ada Lovelace" } = {}) {
  await title(page).fill(task);
  await assignee(page).fill(who);
  await page.getByRole("button", { name: "Add Task", exact: true }).click();
}

/** The sample tasks are still the only ones. */
async function expectNoTaskAdded(page) {
  await expect(tasks(page, "Todo")).toHaveText(["Draft spec", "Review examples"]);
  await expect(tasks(page, "Doing")).toHaveText(["Implement parser"]);
  await expect(tasks(page, "Done")).toHaveText(["Create repository"]);
}

test.describe("board", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/board");
  });

  test("shows every text of board.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/board"));
    await expectNoTaskAdded(page);
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("Scroll horizontal keeps the three columns side by side and scrolls them inside the screen at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const boxes = [];
    for (const name of ["Todo", "Doing", "Done"]) boxes.push(await column(page, name).boundingBox());
    const [todo, doing, done] = boxes;
    expect(doing.x).toBeGreaterThanOrEqual(todo.x + todo.width);
    expect(done.x).toBeGreaterThanOrEqual(doing.x + doing.width);
    expect(Math.abs(doing.y - todo.y)).toBeLessThan(2);
    expect(Math.abs(done.y - todo.y)).toBeLessThan(2);
    expect(done.x + done.width, "the last column starts out of sight").toBeGreaterThan(320);

    await column(page, "Done").scrollIntoViewIfNeeded();
    await expect(column(page, "Done")).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await submit(page);
    await expect(tasks(page, "Todo")).toHaveCount(3);
    await expectPrivate();
  });

  test("taskTitle validation required", async ({ page }) => {
    await expect(title(page)).not.toHaveAttribute("aria-invalid", "true");
    await submit(page, { task: "" });
    await expectRejected(page, title(page), "Task title is required.");
    await expect(assignee(page)).not.toHaveAttribute("aria-invalid", "true");
    await expectNoTaskAdded(page);
  });

  test("taskTitle validation max 120", async ({ page }) => {
    await submit(page, { task: "a".repeat(121) });
    await expectRejected(page, title(page), "Task title must be at most 120 characters.");
    await expectNoTaskAdded(page);
  });

  test("addTask success invalidate BoardTasks", async ({ page }) => {
    const task = "a".repeat(120);
    await submit(page, { task });
    await expect(tasks(page, "Todo")).toHaveCount(3);
    const added = tasks(page, "Todo").filter({ hasText: task });
    await expect(added).toHaveCount(1);
    await expect(added).toContainText("Ada Lovelace");
    await expect(tasks(page, "Doing")).toHaveCount(1);
    await expect(tasks(page, "Done")).toHaveCount(1);
    await expect(title(page)).toHaveValue("");
    await expect(assignee(page)).toHaveValue("");
  });

  test("adds a task without an assignee", async ({ page }) => {
    await submit(page, { task: "Write tests", who: "" });
    await expect(tasks(page, "Todo")).toHaveText(["Draft spec", "Review examples", "Write tests"]);
  });
});

test("addTask exception network", async ({ page }) => {
  await openScreen(page, "screens/board", "?result=network");
  await submit(page);
  await expectFailed(page, "Unable to add task");
  await expectNoTaskAdded(page);
});
