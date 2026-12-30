import { expect, test } from "@playwright/test";
import { expectAccessibleAt320, expectFailed, expectShown, openScreen, vlTexts, watchPrivacy } from "../screen.js";

const message = (page) => page.getByRole("textbox", { name: "Message", exact: true });
const send = (page) => page.getByRole("button", { name: "Send", exact: true });
const addFiles = (page) => page.getByRole("button", { name: "Add files", exact: true });
const lines = (count) => Array.from({ length: count }, (_, index) => `line ${index + 1}`).join("\n");

const heightOf = async (page, count) => {
  await message(page).fill(lines(count));
  return (await message(page).boundingBox()).height;
};

async function chooseFile(page) {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), addFiles(page).click()]);
  await chooser.setFiles({ name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("secret") });
}

test.describe("message-composer", () => {
  test.beforeEach(async ({ page }) => {
    await openScreen(page, "patterns/message-composer");
  });

  test("shows every text of message-composer.vl", async ({ page }) => {
    await expectShown(page, vlTexts("patterns/message-composer"));
  });

  test("fits 320px and has no axe violations in light and dark", async ({ page }) => {
    await expectAccessibleAt320(page);
  });

  test("stores and sends nothing typed or chosen, and reads no chosen file", async ({ page }) => {
    await page.evaluate(() => {
      window.fileReads = [];
      for (const [target, names] of [
        [Blob.prototype, ["text", "arrayBuffer", "stream", "slice", "bytes"]],
        [FileReader.prototype, ["readAsText", "readAsDataURL", "readAsArrayBuffer", "readAsBinaryString"]],
        [URL, ["createObjectURL"]],
        [window, ["createImageBitmap"]],
      ]) {
        for (const name of names) {
          const original = target[name];
          if (!original) continue;
          target[name] = function (...args) {
            window.fileReads.push(name);
            return original.apply(this, args);
          };
        }
      }
    });
    const expectPrivate = await watchPrivacy(page);
    await chooseFile(page);
    await message(page).fill("Hello");
    await send(page).click();
    await expect(message(page)).toHaveValue("");
    expect(await page.evaluate(() => window.fileReads)).toEqual([]);
    await expectPrivate();
  });

  test('disable "Send" when hasMessage is false', async ({ page }) => {
    await expect(send(page)).toBeDisabled();
    await message(page).fill("   \n  ");
    await expect(send(page)).toBeDisabled();
    await message(page).fill("Hello");
    await expect(send(page)).toBeEnabled();
  });

  test('when "Message" changes', async ({ page }) => {
    await message(page).pressSequentially("a");
    await expect(send(page)).toBeEnabled();
    await message(page).press("Backspace");
    await expect(send(page)).toBeDisabled();
  });

  test('when "Add files" is pressed', async ({ page }) => {
    await message(page).fill("Hello");
    await chooseFile(page);
    await expect(message(page)).toHaveValue("Hello");
  });

  test("send success do empty the message field", async ({ page }) => {
    await message(page).fill("Hello");
    await send(page).click();
    await expect(message(page)).toHaveValue("");
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test('send success update hasMessage "false"', async ({ page }) => {
    await message(page).fill("Hello");
    await send(page).click();
    await expect(send(page)).toBeDisabled();
  });

  test("Enter adds a line and does not send", async ({ page }) => {
    await message(page).fill("Hello");
    await message(page).press("Enter");
    await expect(message(page)).toHaveValue("Hello\n");
  });

  test("lines=1-6 grows from one to six lines and then scrolls", async ({ page }) => {
    const empty = (await message(page).boundingBox()).height;
    const one = await heightOf(page, 1);
    expect(one).toBe(empty);
    const lineHeight = await message(page).evaluate((node) => parseFloat(getComputedStyle(node).lineHeight));
    expect(Math.abs((await heightOf(page, 3)) - one - 2 * lineHeight)).toBeLessThanOrEqual(2);
    const six = await heightOf(page, 6);
    expect(Math.abs(six - one - 5 * lineHeight)).toBeLessThanOrEqual(2);
    expect(await heightOf(page, 10)).toBe(six);
    expect(await message(page).evaluate((node) => node.scrollHeight - node.clientHeight)).toBeGreaterThan(lineHeight);
  });

  test('pin keeps "Add files" at the bottom left and "Send" at the bottom right inside the field', async ({ page }) => {
    for (const count of [1, 6]) {
      await message(page).fill(lines(count));
      const field = await message(page).evaluate((node) => {
        let group = node.parentElement;
        while (group.querySelectorAll("button").length < 2) group = group.parentElement;
        const { x, y, width, height } = group.getBoundingClientRect();
        return { x, y, width, height };
      });
      const left = await addFiles(page).boundingBox();
      const right = await send(page).boundingBox();
      for (const beside of [left.x - field.x, field.x + field.width - (right.x + right.width)]) {
        expect(beside).toBeGreaterThanOrEqual(0);
        expect(beside).toBeLessThanOrEqual(24);
      }
      for (const button of [left, right]) {
        const below = field.y + field.height - (button.y + button.height);
        expect(below).toBeGreaterThanOrEqual(0);
        expect(below).toBeLessThanOrEqual(24);
      }
    }
  });
});

test("send exception network", async ({ page }) => {
  await openScreen(page, "patterns/message-composer", "?result=network");
  await message(page).fill("Hello");
  await send(page).click();
  await expectFailed(page, "Your message was not sent. Try again.");
  await expect(message(page)).toHaveValue("Hello");
  await expect(send(page)).toBeEnabled();
});
