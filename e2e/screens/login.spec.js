import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";

const email = "ada@example.com";
const password = "Abcdef1!";

const field = (page, label) => page.getByLabel(label, { exact: true });
const nextScreen = (page, name) => page.getByRole("heading", { name: `Next screen: ${name}`, exact: true });

async function submit(page, values = {}) {
  await field(page, "Email").fill(values.email ?? email);
  await field(page, "Password").fill(values.password ?? password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
}

/** The field carries the message, and the action did not run. */
async function expectRejected(page, label, message) {
  await expect(field(page, label)).toHaveAttribute("aria-invalid", "true");
  await expect(field(page, label)).toHaveAccessibleDescription(message);
  await expect(page.getByText(message, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Next screen:/ })).toHaveCount(0);
}

test.describe("login", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/login");
  });

  test("shows every text of login.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/login"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing that was typed", async ({ page }) => {
    const expectPrivate = await watchPrivacy(page);
    await submit(page);
    await expect(nextScreen(page, "Home")).toBeVisible();
    await expectPrivate();
  });

  for (const [link, target] of [["Forgot Password?", "Password Reset"], ["Create Account", "Sign Up"]]) {
    test(`when "${link}" is pressed`, async ({ page }) => {
      await page.getByRole("link", { name: link, exact: true }).click();
      await expect(nextScreen(page, target)).toBeVisible();
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(field(page, "Email")).toBeVisible();
    });
  }

  test("email validation required", async ({ page }) => {
    await expect(field(page, "Email")).not.toHaveAttribute("aria-invalid", "true");
    await submit(page, { email: "" });
    await expectRejected(page, "Email", "Email is required.");
    await expect(field(page, "Password")).not.toHaveAttribute("aria-invalid", "true");
  });

  test("email validation email", async ({ page }) => {
    await submit(page, { email: "ada" });
    await expectRejected(page, "Email", "Enter a valid email address.");
  });

  test("password validation required", async ({ page }) => {
    await submit(page, { password: "" });
    await expectRejected(page, "Password", "Password is required.");
    await expect(field(page, "Email")).not.toHaveAttribute("aria-invalid", "true");
  });

  for (const [rule, value, message] of [
    ["min 8", "Abcde1!", "Password must be at least 8 characters."],
    ['regex "[0-9]"', "Abcdefg!", "Password needs a number."],
    ['regex "[a-z]"', "ABCDEF1!", "Password needs a lowercase letter."],
    ['regex "[A-Z]"', "abcdef1!", "Password needs an uppercase letter."],
    ['regex "[!@#]"', "Abcdefg1", "Password needs one of ! @ #."],
  ]) {
    test(`password validation ${rule}`, async ({ page }) => {
      await submit(page, { password: value });
      await expectRejected(page, "Password", message);
    });
  }

  test("password shows only the first rule it breaks", async ({ page }) => {
    await submit(page, { password: "a" });
    await expectRejected(page, "Password", "Password must be at least 8 characters.");
    await expect(page.getByText("Password needs a number.", { exact: true })).toHaveCount(0);
  });

  test('login success transition "Home"', async ({ page }) => {
    await submit(page);
    await expect(nextScreen(page, "Home")).toBeVisible();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(field(page, "Email")).toBeVisible();
  });
});

for (const [name, message] of [
  ["unauthorized", "Invalid email or password"],
  ["network", "Please check your connection"],
]) {
  test(`login exception ${name}`, async ({ page }) => {
    await openScreen(page, "screens/login", `?result=${name}`);
    await submit(page);
    await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Next screen:/ })).toHaveCount(0);
  });
}
