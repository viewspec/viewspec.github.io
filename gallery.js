import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseViewLayout } from "@viewspec/core";
import { content, examples as firstPage } from "./content.js";
import { groups, upstream } from "./groups.js";
import { screens } from "./live.js";
import { code, escape, footer, head, header, highlight, languages, loadExample, repo, version } from "./page.js";

const quoted = (nodes, keyword) => nodes.find((node) => node.keyword === keyword)?.tokens[0].quoted ?? "";
const exceptionNames = (nodes) => nodes.flatMap((node) =>
  node.keyword === "exception" ? node.children.map((child) => child.keyword) : exceptionNames(node.children));

/** An example as the pages show it. It has a page only when its live screen exists. */
function read(group, name, live) {
  const id = `${group}/${name}`;
  const vl = readFileSync(`examples/${id}.vl`, "utf8");
  const { nodes } = parseViewLayout(vl);
  const example = { id, group, title: quoted(nodes, "screen"), summary: quoted(nodes, "summary") };
  if (!live) {
    const source = upstream[group]
      ? `${repo}/blob/v${version}/examples/${upstream[group]}/${name}.vsp`
      : `${repo}/tree/v${version}/examples`;
    return { ...example, source };
  }
  mkdirSync(`dist/wireframes/${group}`, { recursive: true });
  const { mobile, vsp, spec, width, height } = loadExample(group, name, `wireframes/${id}.svg`);
  const files = [
    [`${name}.vl`, vl],
    ...(mobile ? [[`${name}.mobile.vl`, mobile]] : []),
    [`${name}.vsp`, vsp],
  ];
  const module = readFileSync(`live/${id}.tsx`, "utf8");
  const word = module.match(/^export const word = "(.*)";$/m)?.[1];
  if (!word || !files.some(([, text]) => text.includes(word))) throw new Error(`live/${id}.tsx: export a word that its example holds`);
  const extraData = /^export const extraData = true;$/m.test(module);
  const [minWidth, minHeight] = ["minWidth", "minHeight"].map((name) => module.match(new RegExp(`^export const ${name} = (\\d+);$`, "m"))?.[1]);
  return { ...example, files, word, extraData, minWidth, minHeight, width, height, exceptions: [...new Set(exceptionNames(spec.nodes))] };
}

const fill = (text, file) => text.replace("{file}", file);

/** A whole page of the gallery. */
function document({ language, path, title, description, main, script }) {
  const page = content[language];
  return `${head({ language, title: `${title} · ViewSpec`, description, path, extra: '<link rel="stylesheet" href="/gallery.css">' })}
<body>
${header(language, path)}
<main id="main" class="wrap gallery">
${main}
</main>
${footer([...page.links, ["/third-party-notices.txt", page.gallery.notices]])}
<script>
${script}
</script>
</body>
</html>
`;
}

function list(language, examples) {
  const page = content[language];
  const text = page.gallery;
  const english = language === "en" ? "" : ' lang="en"';
  const translated = (id) => {
    const index = firstPage.findIndex(([name]) => id === `patterns/${name}`);
    return language === "en" || index < 0 ? "" : page.examples.items[index];
  };
  const search = (...fields) => escape(fields.filter(Boolean).join("\n").toLowerCase());
  const card = ({ id, title, summary, word, width, height }) => {
    const local = translated(id);
    return `<article data-search="${search(title, local, word, summary)}"><div class="thumb"><img src="/wireframes/${id}.svg" alt="${page.examples.alt} ${escape(title)}" width="${width}" height="${height}" loading="lazy"></div>
<h3${english}><a href="${page.path}examples/${id}/">${escape(title)}</a></h3>${local && `<p>${local}</p>`}<code>${escape(word)}</code></article>`;
  };
  const section = (group) => {
    const members = examples.filter((example) => example.group === group);
    const ready = members.filter((example) => example.files);
    const soon = members.filter((example) => !example.files);
    return members.length === 0 ? "" : `<section data-group="${group}">
<h2>${text.groups[group]}</h2>
${ready.length ? `<div class="cards">${ready.map(card).join("\n")}</div>` : ""}
${soon.length ? `<div class="soon"><h3>${text.soon}</h3><ul${english}>${soon.map(({ title, summary, source }) => `<li data-search="${search(title, summary)}"><a href="${source}">${escape(title)}</a></li>`).join("\n")}</ul></div>` : ""}
</section>`;
  };
  return document({
    language,
    path: "examples/",
    title: text.title,
    description: text.description,
    main: `<h1>${text.title}</h1>
<div class="filters" hidden>
<fieldset role="radiogroup" aria-label="${text.group}">${["", ...groups].map((group) => `<label><input type="radio" name="group" value="${group}"${group ? "" : " checked"}>${text.groups[group || "all"]}</label>`).join("")}</fieldset>
<input type="search" aria-label="${text.search}" placeholder="${text.search}" autocomplete="off">
</div>
<p class="empty" role="status"></p>
${groups.map(section).join("\n")}`,
    script: `{
  const filters = document.querySelector(".filters");
  const radios = [...filters.querySelectorAll("[type=radio]")];
  const search = filters.querySelector("[type=search]");
  const status = document.querySelector(".empty");
  const apply = () => {
    const group = radios.find((radio) => radio.checked).value;
    const query = search.value.trim().toLowerCase();
    let found = 0;
    for (const section of document.querySelectorAll("[data-group]")) {
      let shown = 0;
      for (const item of section.querySelectorAll("[data-search]")) {
        item.hidden = !((!group || section.dataset.group === group) && item.dataset.search.includes(query));
        if (!item.hidden) shown++;
      }
      const soon = section.querySelector(".soon");
      if (soon) soon.hidden = !soon.querySelector("li:not([hidden])");
      section.hidden = !shown;
      found += shown;
    }
    status.textContent = found ? "" : ${JSON.stringify(text.empty)};
  };
  const address = new URLSearchParams(location.search);
  (radios.find((radio) => radio.value === address.get("group")) ?? radios[0]).checked = true;
  search.value = address.get("q") ?? "";
  filters.addEventListener("input", () => {
    apply();
    const next = new URLSearchParams();
    const group = radios.find((radio) => radio.checked).value;
    if (group) next.set("group", group);
    if (search.value) next.set("q", search.value);
    history.replaceState(null, "", next.size ? "?" + next : location.pathname);
  });
  filters.hidden = false;
  apply();
}`,
  });
}

function detail(language, { id, group, title, summary, files, extraData, minWidth, minHeight, exceptions }) {
  const page = content[language];
  const text = page.gallery;
  const about = group === "components" || group === "cards" ? text.shadcn : text.web;
  const layouts = files.length > 2;
  const name = escape(title);
  const style = [minWidth && `--min-width: ${minWidth}px`, minHeight && `min-height: ${minHeight}px`].filter(Boolean).join("; ");
  const frame = `<iframe title="${text.frame}: ${name}" src="/live/${id}/"${style ? ` style="${style}"` : ""}></iframe>`;
  const file = ([fileName, source], index) => `<div class="file"${layouts && index < 2 ? ` data-layout="${index ? "narrow" : "wide"}"` : ""}>
<div class="name"><p><code>${fileName}</code></p><p class="copy-status" role="status"></p><button type="button" aria-label="${fill(text.copyFile, fileName)}" data-copy="${escape(source)}" data-copied="${fill(text.copied, fileName)}">${page.copy}</button></div>
${code(highlight(source), fileName)}
</div>`;
  return document({
    language,
    path: `examples/${id}/`,
    title,
    description: language === "en" ? summary : `${title}. ${about}`,
    main: `<p><a class="back" href="${page.path}examples/">${text.back}</a></p>
<h1 lang="en">${name}</h1>
<p class="summary" lang="en">${escape(summary)}</p>
<p class="about">${about}${extraData ? ` ${text.extra}` : ""}</p>
<div class="stage">
<div class="screen">
<div class="controls" hidden>${exceptions.length ? `<label for="result">${text.result}</label><select id="result"><option value="">${text.success}</option>${exceptions.map((exception) => `<option>${exception}</option>`).join("")}</select>` : ""}${layouts ? `<button type="button" class="layout">${text.narrow}</button>` : ""}</div>
<div class="window"><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>
${layouts || minWidth ? `<div class="scroller" tabindex="0" role="group" aria-label="${text.frame}">${frame}</div>` : frame}
</div>
</div>
<div class="files">
${files.map(file).join("\n")}
</div>
</div>`,
    script: `{
  let timer;
  for (const button of document.querySelectorAll("[data-copy]")) button.addEventListener("click", async () => {
    const block = button.closest(".file");
    clearTimeout(timer);
    for (const other of document.querySelectorAll(".copy-status")) other.textContent = "";
    const copied = await navigator.clipboard.writeText(button.dataset.copy).then(() => true, () => false);
    if (!copied) getSelection().selectAllChildren(block.querySelector("pre code"));
    const status = block.querySelector(".copy-status");
    status.textContent = copied ? button.dataset.copied : ${JSON.stringify(text.copyFailed)};
    if (copied) timer = setTimeout(() => { status.textContent = ""; }, 4000);
  });
  document.querySelector(".controls").hidden = false;${layouts ? `
  const toggle = document.querySelector(".layout");
  let narrow = matchMedia("(max-width: 40em)").matches;
  const show = () => {
    toggle.textContent = narrow ? ${JSON.stringify(text.wide)} : ${JSON.stringify(text.narrow)};
    document.querySelector(".scroller").classList.toggle("narrow", narrow);
    for (const file of document.querySelectorAll("[data-layout]")) file.hidden = (file.dataset.layout === "narrow") !== narrow;
  };
  toggle.addEventListener("click", () => { narrow = !narrow; show(); });
  show();` : ""}
}`,
  });
}

/** Writes the list and the example pages in both languages and returns their paths below a language's root. */
export function buildGallery() {
  const live = new Set(screens());
  const examples = groups.flatMap((group) => readdirSync(`examples/${group}`)
    .filter((file) => file.endsWith(".vsp"))
    .map((file) => file.slice(0, -".vsp".length))
    .sort()
    .map((name) => read(group, name, live.has(`${group}/${name}`))));
  const pages = examples.filter((example) => example.files);
  const write = (language, path, html) => {
    const folder = `dist${content[language].path}${path}`;
    mkdirSync(folder, { recursive: true });
    writeFileSync(`${folder}index.html`, html);
  };
  for (const language of languages) {
    write(language, "examples/", list(language, examples));
    for (const example of pages) write(language, `examples/${example.id}/`, detail(language, example));
  }
  return ["examples/", ...pages.map(({ id }) => `examples/${id}/`)];
}
