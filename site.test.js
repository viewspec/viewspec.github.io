import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "./build.js";
import { content, examples } from "./content.js";

const { version } = JSON.parse(readFileSync("node_modules/@viewspec/core/package.json", "utf8"));

const pages = Object.entries(content).map(([language, { path, title, description }]) => ({
  language, path, title, description, html: readFileSync(`dist${path}index.html`, "utf8"),
}));

const shape = (value) =>
  Array.isArray(value) ? value.map(shape) : typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value;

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

test("copying an example's code gives the file's text", () => {
  const unescape = (text) => text.replaceAll("&lt;", "<").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  for (const { language, html } of pages) {
    const dialogs = html.match(/<dialog[\s\S]*?<\/dialog>/g);
    assert.equal(dialogs.length, examples.length);
    for (const [index, dialog] of dialogs.entries()) {
      const [name] = examples[index];
      const texts = [...dialog.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(([, block]) => unescape(block.replace(/<[^>]+>/g, "")).trimEnd());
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
