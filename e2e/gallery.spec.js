import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { buildCopy, examples, languages, withPage } from "./gallery.js";
import { expectAccessibleAt, expectFitsAt, openScreen } from "./screen.js";

const example = (id) => examples.find((item) => item.id === id);
/** The shadcn/ui examples, whose demos keep their original axe violations. */
const isDemo = (id) => /^(components|cards)\//.test(id);

async function open(page, path) {
  const response = await page.goto(path);
  expect(response.status(), `GET ${path}`).toBe(200);
}

const liveFrame = (page, title) => page.frameLocator(`iframe[title="Live screen: ${title}"], iframe[title="실제 화면: ${title}"]`);

/** Records the URL of every http(s) request of the page and its frames. */
function watchRequests(page) {
  const urls = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (["http:", "https:"].includes(url.protocol)) urls.push(url);
  });
  return urls;
}

/** The web font that the head of every page loads, as the first page did before the gallery. */
const fontOrigins = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];

/** The requested URLs that go neither to the site nor to the web font. */
const outside = (urls, baseURL) => urls.filter((url) => ![new URL(baseURL).origin, ...fontOrigins].includes(url.origin)).map(String);

/** The widths of the live frame, of the room it has, and of what that room scrolls. */
const frameSize = (page) =>
  page.locator("iframe").evaluate((frame) => ({ frame: frame.clientWidth, room: frame.parentElement.clientWidth, content: frame.parentElement.scrollWidth }));

/**
 * The parts of a screen that start left of the page, where no scrolling reaches them, as a centered part wider than the screen does.
 * Parts that their own box scrolls or clips, and parts placed out of the flow, are not counted.
 */
const cutOffLeft = (page) =>
  page.locator("#root > *").evaluate((screen) => {
    const boxed = (element) => {
      for (let box = element.parentElement; box && box !== screen; box = box.parentElement) {
        if (getComputedStyle(box).overflowX !== "visible") return true;
      }
      return false;
    };
    return [...screen.querySelectorAll("*")]
      .filter((element) => {
        const { width, left } = element.getBoundingClientRect();
        const { position, visibility } = getComputedStyle(element);
        return width > 1 && left < -1 && visibility !== "hidden" && !["absolute", "fixed"].includes(position) && !boxed(element);
      })
      .map((element) => `${element.tagName.toLowerCase()} ${element.getAttribute("data-slot") ?? ""} at ${Math.round(element.getBoundingClientRect().left)}px`);
  });

/** The screen scrolls in a box of its own, so a part wider than the screen widens that box, not the document. */
async function expectScreenFits(page, width) {
  const { content, room } = await page.locator("#root > *").evaluate((screen) => ({ content: screen.scrollWidth, room: screen.clientWidth }));
  expect.soft(content, `screen content width at ${width}px`).toBeLessThanOrEqual(room);
}

const radio = (page, name) => page.getByRole("radio", { name, exact: true });
const groupHeading = (page, name) => page.getByRole("heading", { level: 2, name, exact: true });
const visibleCards = (page) => page.locator("article:visible");
const visibleSources = (page) => page.locator('a[href*="/blob/v"][href$=".vsp"]:visible');

/** Expects the card of `id` to be the only example on the list. */
async function expectOnly(page, root, id) {
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(visibleCards(page).locator(`a[href="${root}examples/${id}/"]`)).toBeVisible();
  await expect(visibleSources(page)).toHaveCount(0);
}

async function tabTo(page, target) {
  for (let presses = 0; presses < 40; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  await expect(target, "reached with Tab").toBeFocused();
}

test.describe("list", () => {
  test("a group and a search are chosen with the keyboard, kept in the address, and restored from it", async ({ page }) => {
    await open(page, "/examples/");
    await expect(radio(page, "All")).toBeChecked();
    await tabTo(page, radio(page, "All"));
    await page.keyboard.press("ArrowRight");
    await expect(radio(page, "Product screens")).toBeChecked();
    await expect(groupHeading(page, "Product screens")).toBeVisible();
    await expect(groupHeading(page, "Patterns")).toBeHidden();

    const search = page.getByRole("searchbox", { name: "Search", exact: true });
    await tabTo(page, search);
    await page.keyboard.type("login");
    await expectOnly(page, "/", "screens/login");
    await expect.poll(() => Object.fromEntries(new URL(page.url()).searchParams)).toEqual({ group: "screens", q: "login" });

    await page.reload();
    await expect(radio(page, "Product screens")).toBeChecked();
    await expect(search).toHaveValue("login");
    await expectOnly(page, "/", "screens/login");
    await expect(groupHeading(page, "Patterns")).toBeHidden();
  });

  /** Each within one group, because summaries of another group also say "login". */
  const searches = [
    ["title", "/", "screens", "LOGIN", "screens/login"],
    ["summary", "/", "screens", "Authentication Screen", "screens/login"],
    ["word", "/", "screens", "CARDDECLINED", "screens/payment-error"],
    ["Korean title", "/ko/", "patterns", "새 메시지 따라가기", "patterns/chat"],
  ];
  for (const [field, root, group, query, id] of searches) {
    test(`search matches the ${field} in any case`, async ({ page }) => {
      await open(page, `${root}examples/?${new URLSearchParams({ group, q: query })}`);
      await expectOnly(page, root, id);
    });
  }

  test("search and group also filter the examples that are not here yet", async ({ page }) => {
    test.setTimeout(90_000);
    const work = mkdtempSync(join(tmpdir(), "gallery-spec-"));
    try {
      const dist = buildCopy(join(work, "copy"), (copy) => {
        for (const group of ["components", "cards"]) rmSync(join(copy, "live", group), { recursive: true, force: true });
      });
      await page.route((url) => url.pathname === "/examples/", (route) => route.fulfill({ path: join(dist, "examples/index.html"), contentType: "text/html" }));
      await open(page, "/examples/?group=components&q=accordion");
      await expect(radio(page, "Components")).toBeChecked();
      await expect(page.getByRole("link", { name: "Accordion", exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "Alert Dialog", exact: true })).toBeHidden();
      await expect(page.getByRole("heading", { level: 3, name: "Not here yet", exact: true })).toBeVisible();
      await expect(groupHeading(page, "Cards")).toBeHidden();
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });

  const empty = [
    ["/", "Search", "No examples match."],
    ["/ko/", "검색", "맞는 예시가 없습니다."],
  ];
  for (const [root, label, message] of empty) {
    test(`${root}examples/ says when no example matches`, async ({ page }) => {
      await open(page, `${root}examples/`);
      await expect(page.getByText(message, { exact: true })).toBeHidden();
      await page.getByRole("searchbox", { name: label, exact: true }).fill("zzzz");
      await expect(page.getByText(message, { exact: true })).toBeVisible();
      await expect(visibleCards(page)).toHaveCount(0);
      await expect(visibleSources(page)).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);
    });
  }

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("every example is listed and the controls are hidden", async ({ page }) => {
      await open(page, "/examples/");
      await expect(visibleCards(page)).toHaveCount(withPage.length);
      await expect(visibleSources(page)).toHaveCount(examples.length - withPage.length);
      await expect(radio(page, "All")).toBeHidden();
      await expect(page.getByRole("searchbox")).toBeHidden();
    });

    test("orders shows both .vl files and no layout button", async ({ page }) => {
      await open(page, "/examples/screens/orders/");
      for (const file of Object.keys(example("screens/orders").files)) await expect(page.getByText(file, { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: /layout$/ })).toBeHidden();
    });
  });
});

test.describe("layout", () => {
  /** The list and every example page. */
  const paths = languages.flatMap(({ root }) => ["", ...withPage.map(({ id }) => `${id}/`)].map((path) => `${root}examples/${path}`));

  for (const path of paths) {
    test(`${path} does not overflow and has no axe violation`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, path);
      await page.evaluate(() => document.fonts.ready);
      for (const colorScheme of ["light", "dark"]) {
        for (const width of [320, 375, 768, 1280]) {
          await page.emulateMedia({ colorScheme });
          await page.setViewportSize({ width, height: 720 });
          const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
          expect.soft(scrollWidth, `page width at ${width}px in ${colorScheme}`).toBeLessThanOrEqual(width);
          const { violations } = await new AxeBuilder({ page }).options({ iframes: false }).analyze();
          const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
          expect.soft(found, `axe at ${width}px in ${colorScheme}`).toEqual([]);
        }
      }
    });
  }

  /** 320px is covered by each screen's own spec, in the states that it opens. */
  for (const { id } of withPage.filter(({ id }) => !isDemo(id))) {
    test(`/live/${id}/ does not overflow and has no axe violation at 375, 768, and 1280px`, async ({ page }) => {
      await openScreen(page, id);
      await expect(page.locator("#root > *").first()).toBeVisible();
      for (const width of [375, 768, 1280]) await test.step(`at ${width}px`, () => expectAccessibleAt(page, width));
    });
  }

  for (const { id } of withPage.filter(({ id }) => isDemo(id))) {
    test(`/live/${id}/ does not overflow at 320, 375, 768, and 1280px`, async ({ page }) => {
      await openScreen(page, id);
      await expect(page.locator("#root > *").first()).toBeVisible();
      for (const width of [320, 375, 768, 1280]) await test.step(`at ${width}px`, () => expectFitsAt(page, width, () => expectScreenFits(page, width)));
      await page.setViewportSize({ width: 320, height: 720 });
      await expect.poll(() => cutOffLeft(page), "parts that no sideways scroll can reach at 320px").toEqual([]);
    });
  }

  for (const [width, placed] of [[1280, "beside"], [860, "beside"], [859, "below"], [375, "below"]]) {
    test(`at ${width}px the code is ${placed} the live screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(page, "/examples/screens/login/");
      const screen = await page.locator("iframe").boundingBox();
      const code = await page.locator("pre").first().boundingBox();
      if (placed === "beside") {
        expect(code.x).toBeGreaterThanOrEqual(screen.x + screen.width);
        expect(code.y).toBeLessThan(screen.y + screen.height);
      } else {
        expect(code.y).toBeGreaterThanOrEqual(screen.y + screen.height);
      }
    });
  }
});

test.describe("loading", () => {
  for (const path of ["/", "/ko/", "/examples/", "/ko/examples/"]) {
    test(`${path} requests nothing under /live/ and nothing from outside`, async ({ page, baseURL }) => {
      const urls = watchRequests(page);
      await open(page, path);
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForLoadState("networkidle");
      expect(urls.map((url) => url.pathname).filter((requested) => requested.startsWith("/live/"))).toEqual([]);
      expect(outside(urls, baseURL)).toEqual([]);
    });
  }

  for (const { id, title, exceptions } of withPage) {
    test(`/examples/${id}/ shows its live screen, loads no other, and offers its failures`, async ({ page, baseURL }) => {
      const urls = watchRequests(page);
      await open(page, `/examples/${id}/`);
      await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
      await expect(page.locator(`iframe[title="Live screen: ${title}"]`)).toHaveAttribute("src", `/live/${id}/`);
      await expect(liveFrame(page, title).locator("#root > *").first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      const requested = urls.map((url) => url.pathname);
      expect(requested).toContain(`/live/${id}/`);
      const others = withPage.filter((other) => other.id !== id);
      expect(requested.filter((path) => others.some((other) => new RegExp(`/${other.id}(?![\\w-])`).test(path)))).toEqual([]);
      expect(outside(urls, baseURL)).toEqual([]);

      const result = page.getByRole("combobox", { name: "Next action result", exact: true });
      if (exceptions.length === 0) return expect(result).toHaveCount(0);
      await expect(result).toHaveValue("");
      await expect(result.getByRole("option")).toHaveText(["Success", ...exceptions]);
      for (const name of exceptions) await result.selectOption(name);
    });
  }
});

test.describe("landmarks", () => {
  const mains = async (page) => {
    const counts = await Promise.all(page.frames().map((frame) => frame.getByRole("main").count()));
    return counts.reduce((sum, count) => sum + count, 0);
  };

  /** Demos whose original code holds its own `<main>` (`SidebarInset`), with the number of main landmarks they make. */
  const ownMains = { "components/sidebar": 2 };

  for (const { id, title } of withPage) {
    test(`/examples/${id}/ has one main landmark with its live screen, and so does /live/${id}/ alone`, async ({ page }) => {
      const expected = ownMains[id] ?? 1;
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, `/examples/${id}/`);
      await expect(liveFrame(page, title).locator("#root > *").first()).toBeVisible();
      if (!isDemo(id)) {
        const embedded = await new AxeBuilder({ page }).analyze();
        const landmarks = embedded.violations.map((violation) => violation.id).filter((rule) => ["landmark-unique", "landmark-no-duplicate-main"].includes(rule));
        expect.soft(landmarks, "axe across the page and its frame").toEqual([]);
      }
      expect.soft(await mains(page), "main landmarks across the page and its frame").toBe(expected);

      await open(page, `/live/${id}/`);
      await expect(page.locator("#root > *").first()).toBeVisible();
      expect(await mains(page), "main landmarks of the live screen alone").toBe(expected);
      if (!isDemo(id)) expect((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id), "axe on the live screen alone").toEqual([]);
    });
  }
});

test.describe("example page", () => {
  test("the Result choice makes the next action fail, and Success lets it through again", async ({ page }) => {
    await open(page, "/examples/screens/login/");
    const screen = liveFrame(page, "Login");
    await screen.getByLabel("Email", { exact: true }).fill("mina@example.com");
    await screen.getByLabel("Password", { exact: true }).fill("Passw0rd!");
    const result = page.getByRole("combobox", { name: "Next action result", exact: true });

    await result.selectOption("unauthorized");
    await screen.getByRole("button", { name: "Login", exact: true }).click();
    await expect(screen.getByRole("alert")).toContainText("Invalid email or password");

    await result.selectOption({ label: "Success" });
    await screen.getByRole("button", { name: "Login", exact: true }).click();
    await expect(screen.getByRole("heading", { name: "Next screen: Home", exact: true })).toBeVisible();
  });

  test("the Korean page labels the Result choice in Korean", async ({ page }) => {
    await open(page, "/ko/examples/screens/login/");
    const result = page.getByRole("combobox", { name: "다음 동작의 결과", exact: true });
    await expect(result.getByRole("option")).toHaveText(["성공", ...example("screens/login").exceptions]);
  });

  const copies = [
    {
      root: "/",
      button: (file) => `Copy ${file}`,
      copied: (file) => `Copied ${file}.`,
      failed: "Unable to copy. The file is selected, so copy it yourself.",
    },
    {
      root: "/ko/",
      button: (file) => `${file} 복사`,
      copied: (file) => `${file} 파일을 복사했습니다.`,
      failed: "복사하지 못했습니다. 파일을 선택해 두었으니 직접 복사하세요.",
    },
  ];
  const { files } = example("screens/orders");

  for (const { root, button, copied, failed } of copies) {
    test(`${root}: each copy button puts the whole file on the clipboard and says so`, async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await open(page, `${root}examples/screens/orders/`);
      for (const [file, text] of Object.entries(files)) {
        if (file === "orders.mobile.vl") await page.getByRole("button", { name: /^(Narrow layout|좁은 창 배치)$/ }).click();
        await page.getByRole("button", { name: button(file), exact: true }).click();
        await expect(page.getByRole("status").filter({ hasText: copied(file) })).toHaveText(copied(file));
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
      }
    });

    test(`${root}: when copying fails, the file is selected and the status says so`, async ({ page }) => {
      await page.addInitScript(() => {
        navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
      });
      await open(page, `${root}examples/screens/orders/`);
      await page.getByRole("button", { name: button("orders.vsp"), exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: failed })).toHaveText(failed);
      expect((await page.evaluate(() => String(getSelection()))).trimEnd()).toBe(files["orders.vsp"].trimEnd());
    });
  }

  const layouts = [
    ["/", "Narrow layout", "Wide layout"],
    ["/ko/", "좁은 창 배치", "넓은 창 배치"],
  ];
  for (const [root, narrow, wide] of layouts) {
    test(`${root}: the orders layout button changes the frame width and the .vl together`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, `${root}examples/screens/orders/`);
      const screen = liveFrame(page, "Orders");
      const file = (name) => page.getByText(name, { exact: true });
      const expectWide = async () => {
        await expect.poll(async () => (await frameSize(page)).frame).toBeGreaterThanOrEqual(720);
        const { frame, room, content } = await frameSize(page);
        expect({ frame, content }, "the screen fills the frame and does not scroll").toEqual({ frame: room, content: room });
        await expect(screen.getByRole("table", { name: "Recent orders" })).toBeVisible();
        await expect(file("orders.vl")).toBeVisible();
        await expect(file("orders.mobile.vl")).toBeHidden();
        await expect(file("orders.vsp")).toBeVisible();
      };

      await expectWide();
      await page.getByRole("button", { name: narrow, exact: true }).click();
      await expect.poll(async () => (await frameSize(page)).frame).toBe(390);
      await expect(screen.getByRole("button", { name: "Filters", exact: true })).toBeVisible();
      await expect(file("orders.mobile.vl")).toBeVisible();
      await expect(file("orders.vl")).toBeHidden();
      await expect(file("orders.vsp")).toBeVisible();

      await page.getByRole("button", { name: wide, exact: true }).click();
      await expectWide();
    });
  }

  for (const width of [375, 640]) {
    test(`at ${width}px the orders page starts narrow, at 390px or the frame width when smaller`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(page, "/examples/screens/orders/");
      await expect(page.getByRole("button", { name: "Wide layout", exact: true })).toBeVisible();
      await expect(page.getByText("orders.mobile.vl", { exact: true })).toBeVisible();
      await expect(page.getByText("orders.vl", { exact: true })).toBeHidden();
      const { frame, room, content } = await frameSize(page);
      expect({ frame, content }).toEqual({ frame: Math.min(390, room), content: room });
    });
  }

  test("at 641px the orders page starts wide, and the 720px screen scrolls sideways in its frame", async ({ page }) => {
    await page.setViewportSize({ width: 641, height: 800 });
    await open(page, "/examples/screens/orders/");
    await expect(page.getByRole("button", { name: "Narrow layout", exact: true })).toBeVisible();
    const { frame, room, content } = await frameSize(page);
    expect(room).toBeLessThan(720);
    expect({ frame, content }).toEqual({ frame: 720, content: 720 });
  });

  for (const [width, height] of [[1280, 900], [375, 812], [320, 568]]) {
    test(`at ${width}x${height} the open drawer's Submit and Cancel are inside the live frame, and Cancel closes it`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, "/examples/components/drawer/");
      const screen = liveFrame(page, "Drawer");
      await screen.getByRole("button", { name: "Open Drawer", exact: true }).click();
      const drawer = screen.getByRole("dialog");
      await expect(drawer).toBeVisible();
      /** As a user does, scrolls the outer page until the live frame is in view. */
      await page.locator('iframe[title="Live screen: Drawer"]').evaluate((frame) => frame.scrollIntoView({ block: "end" }));
      const cancel = drawer.getByRole("button", { name: "Cancel", exact: true });
      for (const name of ["Submit", "Cancel"]) {
        const button = drawer.getByRole("button", { name, exact: true });
        const outsideFrame = () =>
          button.evaluate((element) => {
            const { top, right, bottom, left } = element.getBoundingClientRect();
            return Math.round(Math.max(0, -top, -left, bottom - innerHeight, right - innerWidth));
          });
        await expect.soft.poll(outsideFrame, `px of ${name} outside the frame`).toBe(0);
      }
      await cancel.click({ timeout: 5_000 });
      await expect(drawer).toBeHidden();
    });
  }

  for (const [root, frameName] of [["/", "Live screen"], ["/ko/", "실제 화면"]]) {
    test(`${root}: the sidebar demo gets its desktop width, scrolling sideways in its frame, except on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, `${root}examples/components/sidebar/`);
      const screen = liveFrame(page, "Sidebar");
      const entry = screen.getByText("Playground", { exact: true });
      await expect(entry).toBeInViewport();
      const group = page.getByRole("group", { name: frameName, exact: true });
      await expect(group.locator("iframe")).toBeVisible();
      await expect(group).toHaveAttribute("tabindex", "0");
      const wide = await frameSize(page);
      expect(wide.frame).toBeGreaterThanOrEqual(768);
      const scrolled = await group.evaluate((element) => {
        element.scrollLeft = element.scrollWidth;
        return element.scrollLeft;
      });
      expect(scrolled, "the frame's container scrolls to the frame's right edge").toBe(wide.frame - wide.room);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);

      await page.setViewportSize({ width: 375, height: 800 });
      await page.reload();
      await expect(screen.getByRole("button", { name: "Toggle Sidebar", exact: true })).toBeVisible();
      await expect(entry).toBeHidden();
      const { frame, room, content } = await frameSize(page);
      expect({ frame, content }, "on a phone the frame is as wide as its room").toEqual({ frame: room, content: room });
    });
  }

  test("at 1280x860 the message composer's field is inside the first view", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await open(page, "/examples/patterns/message-composer/");
    const field = liveFrame(page, "Message Composer").getByRole("textbox", { name: "Message", exact: true });
    await expect(field).toBeInViewport({ ratio: 1 });
  });

  for (const [height, moved, does] of [[703, 100, "scrolls away with the page"], [704, 0, "stays in place"]]) {
    test(`in a ${height}px tall window the screen column ${does}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height });
      await open(page, "/examples/screens/orders/");
      const top = async (scroll) => {
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), scroll);
        return (await page.locator("iframe").boundingBox()).y;
      };
      expect(Math.round((await top(500)) - (await top(600))), "moved by 100px of scrolling").toBe(moved);
    });
  }
});
