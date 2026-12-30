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

const codeTexts = (html) =>
  [...html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(([, block]) => block.replace(/<[^>]+>/g, "").replaceAll("&lt;", "<").replaceAll("&quot;", '"').replaceAll("&amp;", "&").trimEnd());

test("both languages have the same content structure", () => {
  assert.deepEqual(shape(content.ko), shape(content.en));
});

for (const { language, path, title, description, html } of pages) {
  test(`${language}: search engines get a complete head`, () => {
    assert.ok(title.length <= 65 && description.length <= 170, `${title.length} ${description.length}`);
    assert.equal(html.match(/<h1/g).length, 1);
    assert.ok(html.includes(`<link rel="canonical" href="https://viewspec.github.io${path}">`));
    for (const other of pages) assert.ok(html.includes(`hreflang="${other.language}" href="https://viewspec.github.io${other.path}"`));
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    const app = data["@graph"].find((item) => item["@type"] === "SoftwareApplication");
    assert.equal(app.softwareVersion, version);
    assert.ok(html.includes(`<a class="version" href="https://github.com/viewspec/viewspec/releases/tag/v${version}">v${version}</a>`));
    const faq = data["@graph"].find((item) => item["@type"] === "FAQPage");
    assert.equal(faq.mainEntity.length, content[language].faq.items.length);
  });

  test(`${language}: local links and files exist`, () => {
    for (const [, target] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (target.startsWith("#")) assert.ok(html.includes(`id="${target.slice(1)}"`), target);
      else if (target.startsWith("/")) assert.ok(existsSync(`dist${target}`), target);
    }
  });
}

test("the first screen says, shows, and names how Send behaves", () => {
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
    assert.ok(requests.some((url) => url.includes("IBM+Plex+Mono")), `${language} code font`);
    for (const url of requests) assert.ok(!url.includes("IBM+Plex+Sans"), `${language} ${url}`);
  }
  const style = readFileSync("dist/style.css", "utf8");
  assert.ok(style.includes('"Pretendard Variable"'), "style.css does not name Pretendard Variable");
  assert.ok(!style.includes("IBM Plex Sans"), "style.css still names IBM Plex Sans");
});
