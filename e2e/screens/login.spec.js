import { expect, test } from "@playwright/test";
import {
  expectAccessibleAt320,
  expectBackFrom,
  expectFailed,
  expectRejected,
  expectShown,
  field,
  nextScreen,
  openScreen,
  vlTexts,
  watchPrivacy,
} from "../screen.js";

const email = "ada@example.com";
const password = "Abcdef1!";

async function submit(page, values = {}) {
  await field(page, "Email").fill(values.email ?? email);
  await field(page, "Password").fill(values.password ?? password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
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
      await expectBackFrom(page, target, field(page, "Email"));
    });
  }

  test("email validation required", async ({ page }) => {
    await expect(field(page, "Email")).not.toHaveAttribute("aria-invalid", "true");
    await submit(page, { email: "" });
    await expectRejected(page, field(page, "Email"), "Email is required.");
    await expect(field(page, "Password")).not.toHaveAttribute("aria-invalid", "true");
  });

  test("email validation email", async ({ page }) => {
    await submit(page, { email: "ada" });
    await expectRejected(page, field(page, "Email"), "Enter a valid email address.");
  });

  test("password validation required", async ({ page }) => {
    await submit(page, { password: "" });
    await expectRejected(page, field(page, "Password"), "Password is required.");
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
      await expectRejected(page, field(page, "Password"), message);
    });
  }

  test("password shows only the first rule it breaks", async ({ page }) => {
    await submit(page, { password: "a" });
    await expectRejected(page, field(page, "Password"), "Password must be at least 8 characters.");
    await expect(page.getByText("Password needs a number.", { exact: true })).toHaveCount(0);
  });

  test('login success transition "Home"', async ({ page }) => {
    await submit(page);
    await expectBackFrom(page, "Home", field(page, "Email"));
  });
});

test("a submit stopped by validation removes the alert of the failed action", async ({ page }) => {
  await openScreen(page, "screens/login", "?result=unauthorized");
  await submit(page);
  await expectFailed(page, "Invalid email or password");
  await submit(page, { email: "" });
  await expectRejected(page, field(page, "Email"), "Email is required.");
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toHaveCount(0);
});

for (const [name, message] of [
  ["unauthorized", "Invalid email or password"],
  ["network", "Please check your connection"],
]) {
  test(`login exception ${name}`, async ({ page }) => {
    await openScreen(page, "screens/login", `?result=${name}`);
    await submit(page);
    await expectFailed(page, message);
  });
}
