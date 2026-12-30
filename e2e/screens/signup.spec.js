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

const valid = { Name: "Ada Lovelace", Email: "ada@example.com", Password: "Abcdef1!" };

/** `Confirm Password` repeats `Password` unless it is given. */
async function submit(page, values = {}) {
  const filled = { ...valid, ...values };
  filled["Confirm Password"] ??= filled.Password;
  for (const [label, value] of Object.entries(filled)) await field(page, label).fill(value);
  await page.getByRole("button", { name: "Sign Up", exact: true }).click();
}

test.describe("signup", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "screens/signup");
  });

  test("shows every text of signup.vl", async ({ page }) => {
    await expectShown(page, vlTexts("screens/signup"));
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

  test('when "Already have an account?" is pressed', async ({ page }) => {
    await page.getByRole("link", { name: "Already have an account?", exact: true }).click();
    await expectBackFrom(page, "Login", field(page, "Name"));
  });

  for (const [key, label, value, message] of [
    ["name validation required", "Name", "", "Name is required."],
    ["email validation required", "Email", "", "Email is required."],
    ["email validation email", "Email", "ada", "Enter a valid email address."],
    ["password validation required", "Password", "", "Password is required."],
    ["password validation min 8", "Password", "Abcde1!", "Password must be at least 8 characters."],
    ['password validation regex "[0-9]"', "Password", "Abcdefg!", "Password needs a number."],
    ['password validation regex "[a-z]"', "Password", "ABCDEF1!", "Password needs a lowercase letter."],
    ['password validation regex "[A-Z]"', "Password", "abcdef1!", "Password needs an uppercase letter."],
    ['password validation regex "[!@#]"', "Password", "Abcdefg1", "Password needs one of ! @ #."],
    ["confirmPassword validation required", "Confirm Password", "", "Confirm Password is required."],
    ["confirmPassword validation match password", "Confirm Password", "Abcdef1@", "Confirm Password does not match Password."],
  ]) {
    test(key, async ({ page }) => {
      await expect(field(page, label)).not.toHaveAttribute("aria-invalid", "true");
      await submit(page, { [label]: value });
      await expectRejected(page, field(page, label), message);
    });
  }

  test("password shows only the first rule it breaks", async ({ page }) => {
    await submit(page, { Password: "a" });
    await expectRejected(page, field(page, "Password"), "Password must be at least 8 characters.");
    await expect(page.getByText("Password needs a number.", { exact: true })).toHaveCount(0);
  });

  test('signUp success transition "Home"', async ({ page }) => {
    await submit(page);
    await expectBackFrom(page, "Home", field(page, "Name"));
  });
});

for (const [name, message] of [
  ["duplicatedEmail", "This email is already registered"],
  ["network", "Please check your connection"],
]) {
  test(`signUp exception ${name}`, async ({ page }) => {
    await openScreen(page, "screens/signup", `?result=${name}`);
    await submit(page);
    await expectFailed(page, message);
  });
}
