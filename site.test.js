import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import "./build.js";
import { content, examples } from "./content.js";

const { version } = JSON.parse(readFileSync("node_modules/@viewspec/core/package.json", "utf8"));

const pages = Object.entries(content).map(([language, { path, title, description }]) => ({
  language, path, title, description, html: readFileSync(`dist${path}index.html`, "utf8"),
}));

const shape = (value) =>
  Array.isArray(value) ? value.map(shape) : typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value;

const decodeEntities = (text) => text.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

const codeTexts = (html) =>
  [...html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(([, block]) => decodeEntities(block.replace(/<[^>]+>/g, "")).trimEnd());

const jsonLd = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])["@graph"];

const softwareApplication = (html) => jsonLd(html).find((item) => item["@type"] === "SoftwareApplication");

test("both languages have the same content structure", () => {
  assert.deepEqual(shape(content.ko), shape(content.en));
});

for (const { language, path, title, description, html } of pages) {
  test(`${language}: search engines get a complete head`, () => {
    assert.ok(title.length <= 65 && description.length <= 170, `${title.length} ${description.length}`);
    assert.equal(html.match(/<h1/g).length, 1);
    assert.ok(html.includes(`<link rel="canonical" href="https://viewspec.github.io${path}">`));
    for (const other of pages) assert.ok(html.includes(`hreflang="${other.language}" href="https://viewspec.github.io${other.path}"`));
    assert.equal(softwareApplication(html).softwareVersion, version);
    assert.ok(html.includes(`<a class="version" href="https://github.com/viewspec/viewspec/releases/tag/v${version}">v${version}</a>`));
    const faq = jsonLd(html).find((item) => item["@type"] === "FAQPage");
    assert.equal(faq.mainEntity.length, content[language].faq.items.length);
  });

  test(`${language}: local links and files exist`, () => {
    for (const [, target] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (target.startsWith("#")) assert.ok(html.includes(`id="${target.slice(1)}"`), target);
      else if (target.startsWith("/")) assert.ok(existsSync(`dist${target}`), target);
    }
  });
}

test("the hero says, shows, and names how Send behaves", () => {
  const behavior = 'disable "Send" when hasMessage is false';
  const said = {
    en: "“Keep Send at the bottom right, inside the field. Let the field grow, but only to six lines. Don’t let Send be pressed while the field is empty.”",
    ko: "“전송 버튼은 입력창 안 오른쪽 아래에 고정해 줘. 입력창은 여섯 줄까지만 커지게. 입력창이 비어 있으면 전송은 못 누르게.”",
  };
  const lines = (text) => text.split("\n").map((line) => line.trim());
  assert.ok(lines(readFileSync("examples/message-composer.vsp", "utf8")).includes(behavior), "message-composer.vsp");
  for (const { language, html } of pages) {
    const end = html.indexOf('id="examples"');
    assert.notEqual(end, -1, `${language} examples`);
    const hero = html.slice(0, end).split('<div class="hero">')[1];
    assert.ok(codeTexts(hero).flatMap(lines).includes(behavior), `${language} code`);
    for (const file of ["message-composer.vl", "message-composer.vsp"]) assert.ok(hero.includes(`<code>${file}</code>`), `${language} ${file}`);
    assert.ok(hero.replaceAll("\u00a0", " ").includes(`<blockquote>${said[language]}</blockquote>`), `${language} said`);
  }
});

/** The whole element that carries the id, whatever its tag name. */
const elementById = (html, id) => {
  const open = html.match(new RegExp(`<([a-z][\\w-]*)\\b[^>]*\\sid="${id}"[^>]*>`));
  let depth = 0;
  for (const tag of html.slice(open.index).matchAll(new RegExp(`<(/?)${open[1]}\\b[^>]*>`, "g"))) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return html.slice(open.index, open.index + tag.index + tag[0].length);
  }
  assert.fail(`#${id} is not closed`);
};

test("both pages offer the two install commands in the hero, between the lead and the demo", () => {
  const commands = ["npx skills add viewspec/viewspec", "npm install --global @viewspec/cli"];
  for (const { language, html } of pages) {
    assert.equal(html.match(/\sid="install"/g)?.length, 1, `${language} #install count`);
    const start = html.indexOf('<div class="hero">');
    const hero = html.slice(start, html.indexOf('id="examples"'));
    const heading = hero.indexOf("</h1>");
    const lead = hero.indexOf(content[language].hero.lead);
    const install = hero.search(/<[a-z][^>]*\sid="install"/);
    const demo = hero.indexOf('<div class="demo">');
    assert.ok(heading !== -1 && heading < lead && lead < install && install < demo, `${language} order: h1 ${heading}, lead ${lead}, #install ${install}, demo ${demo}`);
    const block = elementById(hero, "install");
    assert.ok(install + block.length <= demo, `${language} #install holds the demo`);
    assert.deepEqual([...block.matchAll(/<button\b[^>]*\sdata-copy="([^"]*)"/g)].map(([, command]) => command), commands, `${language} copy buttons`);
    const statuses = (block.match(/<[a-z][^>]*>/g) ?? []).filter((tag) => /\sclass="copy-status"/.test(tag) && /\srole="status"/.test(tag));
    assert.equal(statuses.length, 1, `${language} copy status`);
    assert.ok(!hero.includes('href="#install"'), `${language} hero still links to #install`);
    assert.equal(html.split(`data-copy="${commands[0]}"`).length - 1, 1, `${language} ${commands[0]} is offered twice`);
    assert.ok(!html.includes(`<h2>${language === "en" ? "Install" : "설치"}</h2>`), `${language} Install section remains`);
    assert.ok(html.split("<nav>")[1].split("</nav>")[0].includes('href="#install"'), `${language} header link`);
  }
});

/** Each link's href and accessible name, taken from its aria-label or else its text outside decorative svg. */
const links = (html) =>
  [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attributes, inner]) => ({
    href: attributes.match(/\shref="([^"]*)"/)?.[1],
    name: (attributes.match(/\saria-label="([^"]*)"/)?.[1] ?? inner.replace(/<svg\b[^>]*aria-hidden="true"[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim(),
  }));

test("both pages link to GitHub with a star button and to the packages with badges under the commands", () => {
  const badges = [
    "https://www.npmjs.com/package/@viewspec/cli",
    "https://marketplace.visualstudio.com/items?itemName=viewspec.viewspec-vscode",
    "https://open-vsx.org/extension/viewspec/viewspec-vscode",
  ];
  for (const { language, html } of pages) {
    const header = html.match(/<header\b[\s\S]*?<\/header>/)[0];
    const stars = links(header).filter(({ href }) => href === "https://github.com/viewspec/viewspec");
    assert.equal(stars.length, 1, `${language} header repository links`);
    assert.match(stars[0].name, /GitHub/, `${language} star name`);
    assert.match(stars[0].name, /Star/, `${language} star name`);
    assert.doesNotMatch(stars[0].name, /\d/, `${language} star count`);
    for (const [svg] of header.matchAll(/<svg\b[^>]*>/g)) assert.match(svg, /aria-hidden="true"/, `${language} svg`);

    const block = elementById(html, "install");
    const list = block.match(/<(ul|ol)\b[^>]*\sclass="badges"[^>]*>[\s\S]*?<\/\1>/);
    assert.ok(list, `${language} #install has no badges list`);
    assert.ok(list.index > block.lastIndexOf("data-copy="), `${language} badges come before the commands`);
    const [npm, ...extensions] = links(list[0]);
    assert.deepEqual([npm, ...extensions].map((badge) => badge?.href), badges, `${language} badge links`);
    assert.ok(npm.name.includes("npm") && npm.name.includes(`v${version}`), `${language} npm badge: ${npm.name}`);
    assert.deepEqual(extensions.map(({ name }) => name), ["VS Code", "Open VSX"], `${language} extension badges`);

    assert.doesNotMatch(html, /<img\b[^>]*\ssrc="(https?:)?\/\//, `${language} external image`);
  }
});

test("each footer links the contributing guide and code of conduct in its language", () => {
  const blob = "https://github.com/viewspec/viewspec/blob/main";
  const expected = {
    en: [["Contribute", `${blob}/CONTRIBUTING.md`], ["Code of conduct", `${blob}/CODE_OF_CONDUCT.md`]],
    ko: [["기여하기", `${blob}/docs/ko/community/contributing.md`], ["행동 강령", `${blob}/docs/ko/community/code-of-conduct.md`]],
  };
  for (const { language, html } of pages) {
    const footer = links(html.match(/<footer\b[\s\S]*?<\/footer>/)[0]);
    for (const [name, href] of expected[language]) assert.equal(footer.find((link) => link.name === name)?.href, href, `${language} ${name}`);
  }
});

test("each language has its own 1200×630 share image that the page describes", () => {
  const headline = {
    en: "Layout and behavior that are hard to explain to an AI, written down",
    ko: "AI에게 설명하기 어려운 배치와 동작, 직관적으로 적으세요",
  };
  const images = pages.map(({ language, html }) => {
    const meta = (property) => html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1];
    const url = `https://viewspec.github.io/og-${language}.png`;
    assert.equal(meta("og:image"), url, `${language} og:image`);
    assert.equal(softwareApplication(html).image, url, `${language} JSON-LD image`);
    const alt = decodeEntities(meta("og:image:alt") ?? "").replaceAll("\u00a0", " ");
    for (const words of ["ViewSpec", headline[language], "lines=1-6", "pin=bottom-right"]) assert.ok(alt.includes(words), `${language} og:image:alt lacks ${words}: ${alt}`);
    const file = `dist/og-${language}.png`;
    assert.ok(existsSync(file), file);
    const png = readFileSync(file);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${file} signature`);
    assert.equal(png.toString("latin1", 12, 16), "IHDR", `${file} header`);
    const size = [png.readUInt32BE(16), png.readUInt32BE(20)];
    assert.deepEqual(size, [1200, 630], `${file} size`);
    assert.deepEqual([meta("og:image:width"), meta("og:image:height")], size.map(String), `${language} declared size`);
    return png;
  });
  assert.ok(!images[0].equals(images[1]), "both languages share one image");
  assert.ok(!existsSync("dist/og.png"), "dist/og.png remains");
});

/** The page's elements as a tree, with the queries the copy script makes: a tag, classes, and an id. */
const parseElements = (html) => {
  const elements = [];
  const open = [];
  const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, "$1</script>");
  for (const [, closing, tag, attributes, selfClosing] of markup.matchAll(/<(\/?)([a-z][\w:-]*)((?:\s+[^\s=/>]+(?:="[^"]*")?)*)\s*(\/?)>/gi)) {
    if (closing) {
      open.splice(open.findLastIndex((element) => element.tag === tag));
      continue;
    }
    const element = { tag, attributes: Object.fromEntries([...attributes.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].map(([, name, value = ""]) => [name, value])), parent: open.at(-1), textContent: "" };
    elements.push(element);
    if (!selfClosing && !/^(meta|link|img|input|br|hr)$/.test(tag)) open.push(element);
  }
  const matches = (element, selector) => {
    assert.match(selector, /^(?:[a-z][\w-]*)?(?:[.#][\w-]+)*$/, "selector this test cannot model");
    return (selector.match(/[.#]?[\w-]+/g) ?? []).every((part) =>
      part[0] === "." ? element.attributes.class?.split(" ").includes(part.slice(1)) : part[0] === "#" ? element.attributes.id === part.slice(1) : element.tag === part);
  };
  const lineage = (element) => (element ? [element, ...lineage(element.parent)] : []);
  for (const element of elements) {
    element.closest = (selector) => lineage(element).find((ancestor) => matches(ancestor, selector)) ?? null;
    element.querySelector = (selector) => elements.find((other) => lineage(other.parent).includes(element) && matches(other, selector)) ?? null;
  }
  return elements;
};

test("each install copy button reports in the install status line", async () => {
  for (const { language, html } of pages) {
    const elements = parseElements(html);
    const inInstall = (element) => element.closest("#install") !== null;
    const buttons = elements.filter((element) => "data-copy" in element.attributes && inInstall(element));
    const statuses = elements.filter((element) => element.attributes.class === "copy-status");
    const status = statuses.find(inInstall);
    assert.equal(buttons.length, 2, `${language} install buttons`);
    for (const button of buttons) {
      button.dataset = { copy: button.attributes["data-copy"] };
      button.addEventListener = (type, listener) => (button[type] = listener);
    }
    const script = html.split("<script>")[1].split("</script>")[0];
    const block = script.split(/^(?=\{$)/m).find((part) => part.includes("[data-copy]"));
    const copied = [];
    runInNewContext(block, {
      document: { querySelectorAll: (selector) => ({ "[data-copy]": buttons, ".copy-status": statuses })[selector] },
      navigator: { clipboard: { writeText: async (text) => copied.push(text) } },
      setTimeout: () => 0,
      clearTimeout: () => {},
    });
    for (const button of buttons) {
      status.textContent = "";
      await button.click();
      assert.equal(copied.at(-1), button.dataset.copy, `${language} clipboard`);
      assert.equal(status.textContent, content[language].copied, `${language} ${button.dataset.copy} status`);
    }
  }
});

test("each example opens a full-size drawing and marks its words once", () => {
  const { html } = pages[0];
  const dialogs = html.match(/<dialog[\s\S]*?<\/dialog>/g);
  assert.equal(dialogs.length, examples.length);
  for (const [index, dialog] of dialogs.entries()) {
    const [name, word] = examples[index];
    assert.ok(dialog.includes(`src="/wireframes/${name}.svg"`), name);
    assert.ok(dialog.includes(`<mark>${word}</mark>`), name);
    assert.ok(!dialog.includes("<mark><mark>"), name);
    assert.ok(dialog.includes('closedby="any"'), name);
    for (const file of [`${name}.vl`, `${name}.vsp`]) assert.ok(dialog.includes(`<p><code>${file}</code></p>`), file);
  }
});

test("each example shows both files' exact text", () => {
  for (const { language, html } of pages) {
    const dialogs = html.match(/<dialog[\s\S]*?<\/dialog>/g);
    assert.equal(dialogs.length, examples.length);
    for (const [index, dialog] of dialogs.entries()) {
      const [name] = examples[index];
      const texts = codeTexts(dialog);
      const files = [`${name}.vl`, `${name}.vsp`].map((file) => readFileSync(`examples/${file}`, "utf8").trimEnd());
      assert.deepEqual(texts, files, `${language} ${name}`);
    }
  }
});

test("the answer about missing words starts the line with do", () => {
  for (const { language, html } of pages) assert.ok(html.includes("<code>do</code>"), language);
  assert.ok(readFileSync("dist/llms.txt", "utf8").includes("start a line with `do`"));
});

test("the site says .vl places elements and .vsp holds behavior and function", () => {
  const copy = {
    en: {
      note: "Select an example to see its two files: <code>.vl</code> for which elements go where and how, <code>.vsp</code> for behavior and function.",
      cell: "What goes where, and how it behaves",
    },
    ko: {
      note: "예시를 선택하면 파일 두 개가 열립니다. <code>.vl</code>에는 어떤 요소를 어디에 어떻게 배치할지, <code>.vsp</code>에는 동작과 기능을 적습니다.",
      cell: "무엇을 어디에 두고, 어떻게 동작하는지",
    },
  };
  for (const { language, html } of pages) {
    const text = html.replaceAll("\u00a0", " ");
    assert.ok(text.includes(copy[language].note), `${language} note`);
    assert.ok(text.includes(`<dt>ViewSpec</dt><dd>${copy[language].cell}</dd>`), `${language} cell`);
  }
  const llms = readFileSync("dist/llms.txt", "utf8");
  assert.ok(llms.includes("every word of `.vl`, which says which elements go where and how\n"), "llms .vl");
  assert.ok(llms.includes("every word of `.vsp`, which says behavior and function\n"), "llms .vsp");
});

test("each editor has a tab and a panel with its steps", () => {
  for (const { language, html } of pages) {
    const { tabs } = content[language].guide;
    assert.equal(html.match(/role="tab"/g).length, tabs.length);
    for (const [index, { name, steps }] of tabs.entries()) {
      assert.ok(html.includes(`aria-controls="panel-${index}">${name}</button>`), name);
      const panel = html.split(`<div class="panel" id="panel-${index}">`)[1].split("</ol>")[0];
      assert.equal(panel.match(/<li>/g).length, steps.length, name);
    }
  }
});

test("six platforms each draw the same message field and two buttons", () => {
  const visible = {
    en: "Ask anything + ↑ Web Ask anything + ↑ Phone Ask anything_ [+] [↑] Terminal Ask anything + ↑ Desktop Ask anything + ↑ Watch Ask anything + ↑ Car",
    ko: "무엇이든 물어보세요 + ↑ 웹 무엇이든 물어보세요 + ↑ 휴대폰 무엇이든 물어보세요_ [+] [↑] 터미널 무엇이든 물어보세요 + ↑ 데스크톱 무엇이든 물어보세요 + ↑ 워치 무엇이든 물어보세요 + ↑ 자동차",
  };
  for (const { language, html } of pages) {
    const section = html.split('<div class="devices">')[1].split("</section>")[0];
    assert.equal(section.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), visible[language], language);
    assert.equal(section.match(/<div [^>]*aria-hidden="true"/g)?.length, 6, language);
  }
});

test("the live field dims Send only while it holds no text", () => {
  for (const { language, html } of pages) {
    const script = html.split("<script>")[1].split("</script>")[0];
    const block = script.split(/^(?=\{$)/m).find((part) => part.includes('getElementById("message")')).split(/^\}$/m)[0] + "}";
    const classes = new Set();
    const toggle = (name, force = !classes.has(name)) => (force ? classes.add(name) : classes.delete(name));
    const send = { classList: { toggle, add: (name) => toggle(name, true), remove: (name) => toggle(name, false) } };
    const listeners = {};
    const area = { value: "", style: {}, parentElement: { querySelector: (selector) => (selector === "span:last-of-type" ? send : null) }, addEventListener: (type, listener) => (listeners[type] = listener) };
    runInNewContext(block, { document: { getElementById: () => area, fonts: { ready: Promise.resolve() } }, addEventListener: () => {} });
    for (const [value, off] of [["", true], ["Hi", false], [" \n ", true], ["Hi", false], ["", true]]) {
      area.value = value;
      listeners.input();
      assert.equal(classes.has("off"), off, `${language} ${JSON.stringify(value)}`);
    }
  }
});

test("both pages serve Pretendard themselves, as the dynamic subset with its license", () => {
  for (const { language, html } of pages) {
    const sheet = [...html.matchAll(/<link\b[^>]*\shref="(\/[^"]+\.css)"/g)]
      .map(([, href]) => `dist${href}`)
      .find((file) => existsSync(file) && /@font-face\s*\{[^}]*'Pretendard Variable'/.test(readFileSync(file, "utf8")));
    assert.ok(sheet, `${language} links no 'Pretendard Variable' stylesheet`);
    const css = readFileSync(sheet, "utf8");
    for (const [face] of css.matchAll(/@font-face\s*\{[^}]*\}/g)) assert.match(face, /font-display:\s*swap\b/);
    const files = [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map(([, url]) => join(dirname(sheet), url));
    assert.ok(files.length > 0, `${language} font urls`);
    for (const file of files) {
      assert.match(file, /^dist\/.*PretendardVariable\.subset\.\d+\.woff2$/);
      assert.ok(existsSync(file), file);
    }
    const shipped = readdirSync("dist", { recursive: true }).filter((file) => /\.(woff2?|otf|ttf|eot)$/.test(file));
    for (const file of shipped) assert.ok(files.includes(join("dist", file)), `${file} is not part of the dynamic subset`);
    assert.match(readFileSync(join(dirname(sheet), "LICENSE.txt"), "utf8"), /SIL Open Font License/i);
  }
});

test("Google Fonts serves only the code font, and the text is set in Pretendard", () => {
  for (const { language, html } of pages) {
    const requests = html.match(/https:\/\/fonts\.googleapis\.com\/css[^"]*/g) ?? [];
    assert.ok(requests.length > 0, `${language} code font request`);
    for (const url of requests) assert.deepEqual([...url.matchAll(/[?&](?:amp;)?family=([^:&]+)/g)].map(([, family]) => family), ["IBM+Plex+Mono"], `${language} ${url}`);
  }
  const style = readFileSync("dist/style.css", "utf8");
  const body = style.match(/^body\s*\{[^}]*?\bfont:\s*([^;}]*)/m)?.[1] ?? "";
  assert.match(body.split(",")[0], /^\S+\s+"Pretendard Variable"$/, `body font: ${body}`);
  const mono = (style.match(/--mono:\s*([^;}]*)/)?.[1] ?? "").split(",").map((family) => family.trim().replaceAll('"', ""));
  assert.ok(mono.includes("IBM Plex Mono") && mono.indexOf("Pretendard Variable") > mono.indexOf("IBM Plex Mono"), `--mono: ${mono.join(", ")}`);
  assert.ok(!style.includes("IBM Plex Sans"), "style.css still names IBM Plex Sans");
});
