import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build as bundle } from "esbuild";
import { buildCopy, examples, languages, repo, version, withPage } from "./e2e/gallery.js";

const site = "https://viewspec.github.io";
const work = mkdtempSync(join(tmpdir(), "gallery-test-"));
process.on("exit", () => rmSync(work, { recursive: true, force: true }));

/** Builds a copy of the project, so that no other test file's `dist/` is touched, and returns its `dist/`. */
const build = (name, change) => buildCopy(join(work, name), change);

const dist = build("as-is");

const read = (path, root = dist) => {
  assert.ok(existsSync(join(root, path)), `dist${path} is not built`);
  return readFileSync(join(root, path), "utf8");
};

const entities = { quot: '"', lt: "<", gt: ">", amp: "&", apos: "'" };
const decode = (text) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(quot|lt|gt|amp|apos));/gi, (_, decimal, hex, name) =>
    name ? entities[name] : String.fromCodePoint(decimal ? Number(decimal) : Number.parseInt(hex, 16)));
const textOf = (html) => decode(html.replace(/<svg\b[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const attribute = (tag, name) => {
  const value = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return value === undefined ? undefined : decode(value);
};
const links = (html) =>
  [...html.matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/g)].map(([, tag, inner]) => ({
    href: attribute(tag, "href"),
    name: attribute(tag, "aria-label") ?? textOf(inner),
  }));
const sorted = (values) => [...values].sort();

/** Expects the list page to link each of `pages` from a card and every other example to GitHub, and only those to have a page. */
function assertListed(root, pages, expectedSources) {
  for (const { language, root: prefix } of languages) {
    const html = read(`${prefix}examples/index.html`, root);
    const cards = html.match(/<article\b[\s\S]*?<\/article>/g) ?? [];
    const cardLinks = cards.map((card) => links(card).find(({ href }) => href?.startsWith(`${prefix}examples/`))?.href);
    assert.deepEqual(sorted(cardLinks), sorted(pages.map(({ id }) => `${prefix}examples/${id}/`)), `${language} cards`);

    const sources = links(html).filter(({ href }) => href?.startsWith(`${repo}/blob/`) && href.endsWith(".vsp"));
    assert.equal(cards.length + sources.length, examples.length, `${language} listed examples`);
    for (const { source: href, title } of expectedSources) assert.equal(sources.find((link) => link.href === href)?.name, title, `${language} ${href}`);
    for (const { href } of sources) assert.ok(href.startsWith(`${repo}/blob/v${version}/examples/`), `${language} ${href}`);

    for (const example of examples) {
      const built = existsSync(join(root, `${prefix}examples/${example.id}/index.html`));
      assert.equal(built, pages.includes(example), `${language} page of ${example.id}`);
    }
  }
}

test("every one of the 101 examples is on the list and has a page", () => {
  assert.equal(examples.length, 101);
  const count = (group) => examples.filter((example) => example.group === group).length;
  assert.equal(count("screens") + count("patterns"), 20);
  assert.deepEqual([count("components"), count("cards")], [66, 15]);
  assert.deepEqual(withPage.map(({ id }) => id), examples.map(({ id }) => id), "live screens");
  assertListed(dist, examples, []);
});

test("each card shows its wireframe, title, and word", () => {
  for (const { language, root } of languages) {
    const cards = read(`${root}examples/index.html`).match(/<article\b[\s\S]*?<\/article>/g) ?? [];
    for (const { id, title } of withPage) {
      const card = cards.find((item) => item.includes(`href="${root}examples/${id}/"`));
      assert.ok(card, `${language} ${id} card`);
      const word = readFileSync(`live/${id}.tsx`, "utf8").match(/export const word = "(.*)";/)[1];
      assert.ok(textOf(card).includes(title), `${language} ${id} title`);
      assert.ok([...card.matchAll(/<code>([\s\S]*?)<\/code>/g)].some(([, code]) => textOf(code) === word), `${language} ${id} word ${word}`);
      const image = attribute(card.match(/<img\b[^>]*>/)?.[0] ?? "", "src");
      assert.ok(image && existsSync(join(dist, image)), `${language} ${id} wireframe ${image}`);
    }
  }
});

test("an example whose live screen is removed loses its page and returns to the GitHub links", () => {
  const removed = ["patterns/message-composer", "components/alert", "cards/account-access"]
    .map((id) => examples.find((example) => example.id === id));
  const changed = build("changed", (copy) => {
    for (const { id } of removed) rmSync(join(copy, `live/${id}.tsx`), { force: true });
  });
  assertListed(changed, withPage.filter((example) => !removed.includes(example)), removed);
});

test("each example page shows every file's exact text and copies the whole file", () => {
  assert.ok(withPage.length > 0);
  for (const { language, root } of languages) {
    for (const { id, files } of withPage) {
      const html = read(`${root}examples/${id}/index.html`);
      const shown = [...html.matchAll(/<p><code>([^<]+)<\/code><\/p>[\s\S]*?<pre\b[^>]*>([\s\S]*?)<\/pre>/g)]
        .map(([, file, block]) => [file, decode(block.replace(/<[^>]+>/g, "")).trimEnd()]);
      assert.deepEqual(Object.fromEntries(shown), Object.fromEntries(Object.entries(files).map(([file, text]) => [file, text.trimEnd()])), `${language} ${id} code`);
      assert.equal(shown.length, Object.keys(files).length, `${language} ${id} code blocks`);

      const buttons = [...html.matchAll(/(<button\b[^>]*\sdata-copy="[^"]*"[^>]*>)([\s\S]*?)<\/button>/g)]
        .map(([, tag, inner]) => [attribute(tag, "aria-label") ?? textOf(inner), attribute(tag, "data-copy")]);
      const expected = Object.entries(files).map(([file, text]) => [language === "en" ? `Copy ${file}` : `${file} 복사`, text]);
      assert.deepEqual(sorted(buttons), sorted(expected), `${language} ${id} copy buttons`);
    }
  }
});

test("each example page says what it shows, a shadcn/ui demo or a web build, and names extra data only when the screen holds it", () => {
  const lines = {
    en: {
      shadcn: "The shadcn/ui demo and the two files that describe it. The same files can build other platforms.",
      web: "A web build of these two files. The same files can build other platforms.",
      extra: "This screen holds more data than the sample in the files.",
    },
    ko: {
      shadcn: "shadcn/ui 데모와 그 화면을 적은 두 파일입니다. 같은 파일로 다른 플랫폼도 만들 수 있습니다.",
      web: "두 파일을 웹으로 만든 예입니다. 같은 파일로 다른 플랫폼도 만들 수 있습니다.",
      extra: "파일의 견본보다 많은 데이터를 넣었습니다.",
    },
  };
  for (const { language, root } of languages) {
    for (const { id, group, title } of withPage) {
      const html = read(`${root}examples/${id}/index.html`);
      const line = lines[language][group === "components" || group === "cards" ? "shadcn" : "web"];
      const extraData = /^export const extraData = true;$/m.test(readFileSync(`live/${id}.tsx`, "utf8"));
      const about = textOf(html.match(/<p class="about">([\s\S]*?)<\/p>/)?.[1] ?? "");
      assert.equal(about, extraData ? `${line} ${lines[language].extra}` : line, `${language} ${id} explanation`);
      if (language === "ko") {
        const meta = (html.match(/<meta\b[^>]*>/g) ?? []).find((tag) => attribute(tag, "name") === "description") ?? "";
        assert.equal(attribute(meta, "content"), `${title}. ${line}`, `${language} ${id} meta description`);
      }
    }
  }
});

test("each live page is kept out of search and may neither connect nor submit a form", () => {
  for (const { id } of withPage) {
    const metas = read(`/live/${id}/index.html`).match(/<meta\b[^>]*>/g) ?? [];
    const content = (name, value) => attribute(metas.find((tag) => attribute(tag, name) === value) ?? "", "content") ?? "";
    assert.match(content("name", "robots"), /\bnoindex\b/, `${id} robots`);
    const policy = content("http-equiv", "Content-Security-Policy").split(";").map((directive) => directive.trim());
    for (const directive of ["connect-src 'none'", "form-action 'none'"]) assert.ok(policy.includes(directive), `${id} CSP ${directive}`);
  }
});

/** The components whose original demo is drawn in shadcn/ui's rhea style, as every card is. */
const rheaComponents = ["attachment", "bubble", "code-block", "marker", "message", "message-scroller", "trace"];

test("each live page wears the one shadcn/ui style of its original demo: rhea for every card and seven components, else nova", () => {
  for (const { id, group, name } of withPage) {
    const style = group === "cards" || (group === "components" && rheaComponents.includes(name)) ? "rhea" : "nova";
    const html = read(`/live/${id}/index.html`);
    assert.equal(attribute(html.match(/<html\b[^>]*>/)[0], "class"), `style-${style}`, `${id} class`);
    const sheets = (html.match(/<link\b[^>]*>/g) ?? []).filter((tag) => attribute(tag, "rel") === "stylesheet");
    assert.deepEqual(sheets.map((tag) => attribute(tag, "href")), [`/live/assets/live-${style}.css`], `${id} stylesheets`);
  }
});

test("each style's stylesheet holds the rules of that style and none of the other", () => {
  for (const [style, other] of [["nova", "rhea"], ["rhea", "nova"]]) {
    const css = read(`/live/assets/live-${style}.css`);
    assert.ok(css.includes(`.style-${style} `), `live-${style}.css lacks .style-${style} rules`);
    assert.ok(!css.includes(`.style-${other} `), `live-${style}.css holds .style-${other} rules`);
  }
});

const append = (copy, file, text) => writeFileSync(join(copy, file), `${readFileSync(join(copy, file), "utf8")}${text}`);
const failure = (name, change) => {
  try {
    build(name, change);
  } catch (error) {
    return String(error.stderr);
  }
  return assert.fail(`the build passes: ${name}`);
};

test("the build stops on a button that a product screen's .vsp says nothing about", () => {
  const stderr = failure("unused-button", (copy) => append(copy, "examples/screens/login.vl", '    Button "Nobody listens"\n'));
  assert.match(stderr, /Error: login: .*Nobody listens/);
});

test("the build stops on a demo's other mistakes, though its buttons may do nothing", () => {
  const stderr = failure("demo-mistake", (copy) => append(copy, "examples/components/accordion.vsp", '\nwhen "Nothing here" is pressed\n  toggle "Nothing here"\n'));
  assert.match(stderr, /Error: accordion: .*Nothing here/);
});

test("the notices name shadcn/ui and its MIT license, and every new page links them", () => {
  const notices = read("/third-party-notices.txt");
  assert.match(notices, /shadcn\/ui/);
  assert.match(notices, /MIT License/);
  for (const { language, root } of languages) {
    const name = language === "en" ? "Open source notices" : "오픈 소스 고지";
    for (const path of ["", ...withPage.map(({ id }) => `${id}/`)]) {
      const footer = read(`${root}examples/${path}index.html`).match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
      assert.equal(links(footer).find((link) => link.name === name)?.href, "/third-party-notices.txt", `${root}examples/${path}`);
    }
  }
});

/** What esbuild puts in each script of the live screens, found by bundling them apart from `live.js`. */
async function bundleScreens() {
  const { metafile } = await bundle({
    entryPoints: [...withPage.map(({ id }) => `live/${id}.tsx`), "live/lib/mount.tsx"],
    bundle: true,
    splitting: true,
    format: "esm",
    minify: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    outdir: join(work, "metafile"),
    write: false,
    metafile: true,
    logLevel: "error",
  });
  return metafile;
}

test("no live screen loads the code of another live screen", async () => {
  const { outputs } = await bundleScreens();
  const screenSources = new Set(withPage.map(({ id }) => `live/${id}.tsx`));
  const borrowed = Object.entries(outputs)
    .filter(([, { entryPoint }]) => screenSources.has(entryPoint))
    .flatMap(([path, { entryPoint }]) => {
      const loaded = new Set([path]);
      for (const script of loaded) {
        for (const imported of outputs[script].imports) if (imported.path in outputs) loaded.add(imported.path);
      }
      const sources = [...loaded].flatMap((script) => Object.keys(outputs[script].inputs));
      return sources.filter((source) => source !== entryPoint && screenSources.has(source)).map((source) => `${entryPoint} loads ${source}`);
    });
  assert.deepEqual(borrowed, []);
});

/** The packages whose code or CSS the live screens ship. */
async function shippedPackages() {
  const metafile = await bundleScreens();
  const code = Object.values(metafile.outputs)
    .flatMap(({ inputs }) => Object.entries(inputs))
    .filter(([, { bytesInOutput }]) => bytesInOutput > 0)
    .map(([path]) => [...path.matchAll(/node_modules\/((?:@[^/]+\/)?[^/]+)\//g)].at(-1)?.[1]);
  const styles = readdirSync("live", { recursive: true })
    .filter((file) => file.endsWith(".css"))
    .flatMap((file) => [...readFileSync(join("live", file), "utf8").matchAll(/^@import "([^."][^"]*)"/gm)].map(([, name]) => name));
  return sorted(new Set([...code, ...styles].filter(Boolean)));
}

/** The folder of an installed package, direct or not. */
function packageFolder(name) {
  const direct = join("node_modules", name);
  if (existsSync(direct)) return direct;
  const prefix = `${name.replace("/", "+")}@`;
  const stored = readdirSync("node_modules/.pnpm").find((folder) => folder.startsWith(prefix));
  return join("node_modules/.pnpm", stored, "node_modules", name);
}

test("the notices name each package the live screens ship, with its license and license text", async () => {
  const names = await shippedPackages();
  for (const known of ["react", "react-dom", "@base-ui/react", "@floating-ui/dom", "tailwindcss", "tw-animate-css"]) {
    assert.ok(names.includes(known), `${known} is not found in the bundle`);
  }
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const notices = read("/third-party-notices.txt");
  const paragraphs = notices.split(/\n\s*\n/);
  const missing = names.flatMap((name) => {
    const folder = packageFolder(name);
    const { license } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
    const file = readdirSync(folder).find((entry) => /^licen[cs]e/i.test(entry));
    const named = new RegExp(`(?<![\\w@/-])${name}(?![\\w/-])`);
    return [
      ...(paragraphs.some((paragraph) => named.test(paragraph) && paragraph.includes(license)) ? [] : [`${name}: not named with ${license}`]),
      ...(flat(notices).includes(flat(readFileSync(join(folder, file), "utf8"))) ? [] : [`${name}: license text`]),
    ];
  });
  assert.deepEqual(missing, []);
});

test("every new page is in the sitemap and names both languages, and no live screen is in it", () => {
  const sitemap = read("/sitemap.xml");
  const entries = sitemap.match(/<url>[\s\S]*?<\/url>/g);
  for (const path of ["examples/", ...withPage.map(({ id }) => `examples/${id}/`)]) {
    const urls = Object.fromEntries(languages.map(({ language, root }) => [language, `${site}${root}${path}`]));
    for (const { language, root } of languages) {
      const url = urls[language];
      const entry = entries.find((item) => item.includes(`<loc>${url}</loc>`));
      assert.ok(entry, `sitemap lacks ${url}`);
      const html = read(`${root}${path}index.html`);
      assert.ok(html.includes(`<link rel="canonical" href="${url}">`), `${url} canonical`);
      assert.ok(html.includes(`hreflang="x-default" href="${urls.en}"`), `${url} x-default`);
      assert.ok(html.includes(`<meta property="og:image" content="${site}/og-${language}.png">`), `${url} og:image`);
      for (const [other, href] of Object.entries(urls)) {
        assert.ok(entry.includes(`hreflang="${other}" href="${href}"`), `sitemap ${url} hreflang ${other}`);
        assert.ok(html.includes(`hreflang="${other}" href="${href}"`), `${url} hreflang ${other}`);
      }
    }
  }
  assert.doesNotMatch(sitemap, /\/live\//);
});

test("the header's Examples link on every gallery page opens the list in its language", () => {
  for (const [root, name] of [["/", "Examples"], ["/ko/", "예시"]]) {
    for (const path of ["", ...withPage.map(({ id }) => `${id}/`)]) {
      const header = read(`${root}examples/${path}index.html`).match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? "";
      assert.equal(links(header).find((link) => link.name === name)?.href, `${root}examples/`, `${root}examples/${path}`);
    }
  }
});

test("the first page's More examples link opens the list in its language", () => {
  for (const [root, name] of [["/", "More examples"], ["/ko/", "예시 더 보기"]]) {
    assert.equal(links(read(`${root}index.html`)).find((link) => link.name === name)?.href, `${root}examples/`, name);
  }
});
