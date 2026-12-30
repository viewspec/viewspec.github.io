import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parseViewLayout, parseViewSpec, validatePair } from "@viewspec/core";
import { renderWireframe } from "@viewspec/renderer-svg";
import { content, examples } from "./content.js";
import { buildLive } from "./live.js";

const site = "https://viewspec.github.io";
const repo = "https://github.com/viewspec/viewspec";
const npm = "https://www.npmjs.com/package/@viewspec/cli";
/** The released version that checks the examples. */
const version = JSON.parse(readFileSync("package.json", "utf8")).dependencies["@viewspec/core"];
const languages = Object.keys(content);

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/ko", { recursive: true });
mkdirSync("dist/wireframes");
cpSync("static", "dist", { recursive: true });
const font = "node_modules/pretendard/dist";
const fontOut = "dist/fonts/pretendard";
cpSync(`${font}/web/variable/pretendardvariable-dynamic-subset.css`, `${fontOut}/pretendardvariable-dynamic-subset.css`);
cpSync(`${font}/web/variable/woff2-dynamic-subset`, `${fontOut}/woff2-dynamic-subset`, { recursive: true });
cpSync(`${font}/LICENSE.txt`, `${fontOut}/LICENSE.txt`);

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const read = (file) => readFileSync(`examples/patterns/${file}`, "utf8");

/** Each line is a block that keeps its own newline, so a wrapped row can hang under its indent and copying gives the source. */
function highlight(source) {
  return source.trimEnd().split("\n").map((line, index, lines) => {
    const [, indent, word, rest] = line.match(/^(\s*)(\S*)(.*)$/);
    const marked = rest.replace(/("(?:\\"|[^"])*")|([a-z]+=)|([^"]+?(?=[a-z]+=|"|$))/g, (part, text, name) =>
      text ? `<i>${escape(text)}</i>` : name ? `<u>${name}</u>` : escape(part));
    const end = index < lines.length - 1 ? "\n" : "";
    return `<span class="line" style="--indent:${indent.length}">${indent}<b>${escape(word)}</b>${marked}${end}</span>`;
  }).join("");
}

/** A named block can scroll sideways, so the keyboard must reach it. */
const code = (source, name) => `<pre${name ? ` tabindex="0" role="group" aria-label="${name}"` : ""}><code>${source}</code></pre>`;

/** Reads a pair of examples, stops the build when it has a mistake, and draws its wireframe. */
function loadExample(name) {
  const [vl, vsp] = [read(`${name}.vl`), read(`${name}.vsp`)];
  const layout = parseViewLayout(vl);
  const spec = parseViewSpec(vsp);
  const problems = [...layout.diagnostics, ...spec.diagnostics, ...validatePair(spec, `${name}.vsp`, [{ fileName: `${name}.vl`, result: layout }])];
  if (problems.length > 0) throw new Error(`${name}: ${problems[0].message}`);
  const svg = renderWireframe(layout);
  writeFileSync(`dist/wireframes/${name}.svg`, svg);
  const [, width, height] = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  return { vl, vsp, width: Math.round(width), height: Math.round(height) };
}

const parserSample = `const { diagnostics } = parseViewLayout(\`screen "Login"

View
  Buton "Continue"
\`);

console.log(diagnostics[0].fix.title);`;
const parserOutput = parseViewLayout('screen "Login"\n\nView\n  Buton "Continue"\n').diagnostics[0].fix.title;

function render(language) {
  const page = content[language];
  const { hero, platforms, why, install, guide, parser, faq, docs } = page;
  const url = site + page.path;
  const copyable = (text) => `<div class="copy">${code(escape(text))}<button type="button" aria-label="${page.copy}: ${escape(text)}" data-copy="${escape(text)}">${page.copy}</button></div>`;
  const composer = loadExample("message-composer");
  const composerSource = highlight(composer.vl.split("View\n")[1].replace(/^ {4}/gm, "").replace("  Form\n", "")
    .replace(' label=hidden placeholder="Ask anything"', "").replaceAll(" label=hidden", ""))
    .replace(/<u>(pin|lines)=<\/u>([\w-]+)/g, "<mark>$1=$2</mark>");
  const behavior = composer.vsp.split("\n").find((line) => line.startsWith('disable "Send" '));
  if (!behavior) throw new Error('message-composer.vsp does not disable "Send"');
  const behaviorSource = highlight(behavior).replace("<b>disable</b>", "<mark>disable</mark>");

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${site}/#site`, name: "ViewSpec", url: `${site}/`, inLanguage: languages },
      {
        "@type": "SoftwareApplication",
        name: "ViewSpec",
        description: page.description,
        url,
        image: `${site}/og-${language}.png`,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "macOS, Linux, Windows",
        softwareVersion: version,
        license: "https://opensource.org/license/mit",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        sameAs: [repo, npm],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: language,
        mainEntity: faq.items.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text: text.replace(/<[^>]+>/g, "") } })),
      },
    ],
  };

  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(page.title)}</title>
<meta name="description" content="${escape(page.description)}">
<link rel="canonical" href="${url}">
${languages.map((other) => `<link rel="alternate" hreflang="${other}" href="${site}${content[other].path}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${site}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ViewSpec">
<meta property="og:title" content="${escape(page.title)}">
<meta property="og:description" content="${escape(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${language === "ko" ? "ko_KR" : "en_US"}">
<meta property="og:image" content="${site}/og-${language}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(`ViewSpec: ${hero.title.replaceAll("\u00a0", " ")}. TextArea "Message" lines=1-6, Button "Send" pin=bottom-right`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f5f5f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1d1d1f" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&display=swap"></noscript>
<link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css">
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>
</head>
<body>
<a class="skip" href="#main">${page.skip}</a>
<header class="top"><div class="wrap bar">
<div class="id"><a class="brand" href="${page.path}"><img src="/logo.svg" alt="" width="32" height="32">ViewSpec</a><a class="version" href="${repo}/releases/tag/v${version}">v${version}</a></div>
<nav>${page.nav.map(([href, text]) => `<a href="${href}">${text}</a>`).join("")}<a class="solid" href="${repo}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>${page.star}</a>${languages.filter((other) => other !== language).map((other) => `<a href="${content[other].path}" hreflang="${other}" lang="${other}">${content[other].name}</a>`).join("")}</nav>
</div></header>
<main id="main">
<div class="hero"><div class="wrap">
<h1>${hero.title}</h1>
<p class="lead">${hero.lead}</p>
<section id="install" aria-label="${install.title}">
<div class="pair">
<div><h2>${install.agent}</h2>${copyable("npx skills add viewspec/viewspec")}</div>
<div><h2>${install.human}</h2>${copyable("npm install --global @viewspec/cli")}</div>
</div>
<p class="copy-status" role="status"></p>
<ul class="badges">
<li><a href="${npm}">npm <span>v${version}</span></a></li>
<li><a href="https://marketplace.visualstudio.com/items?itemName=viewspec.viewspec-vscode">VS Code</a></li>
<li><a href="https://open-vsx.org/extension/viewspec/viewspec-vscode">Open VSX</a></li>
</ul>
</section>
<div class="demo">
<blockquote>${hero.said}</blockquote>
<div class="source">${[["vl", composerSource], ["vsp", behaviorSource]].map(([type, source]) => `<div><p><code>message-composer.${type}</code></p>${code(source, `message-composer.${type}`)}</div>`).join("")}</div>
<div class="live"><label for="message">${hero.try}</label><div class="field"><textarea id="message" rows="1">${hero.draft}</textarea>
<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></span></div></div>
</div>
</div></div>
<section class="wrap" id="examples">
<h2>${page.examples.title}</h2>
<p class="note">${page.examples.note}</p>
<div class="examples">
${examples.map(([name, word, position], index) => {
    const { vl, vsp, width, height } = loadExample(name);
    if (!`${vl}${vsp}`.includes(word)) throw new Error(`${name} does not contain ${word}`);
    const title = page.examples.items[index];
    const image = `<img style="object-position: ${position}" src="/wireframes/${name}.svg" alt="${page.examples.alt} ${title}" width="${width}" height="${height}" loading="lazy">`;
    const marked = new RegExp(word.replace(/^\w+=?/, "(?:<[bu]>)?$&(?:</[bu]>)?"), "g");
    const mark = (source) => highlight(source).replace(marked, `<mark>${word}</mark>`);
    return `<article><div class="frame">${image}</div><h3><button type="button" data-open="${name}">${title}</button></h3><code>${word}</code>
<dialog id="${name}" closedby="any" aria-label="${title}"><form method="dialog"><strong>${title}</strong><button>${page.examples.close}</button></form><div class="drawing" tabindex="0" role="group" aria-label="${page.examples.alt} ${title}"><img src="/wireframes/${name}.svg" alt="" width="${width}" height="${height}" loading="lazy"></div><div class="pair"><div><p><code>${name}.vl</code></p>${code(mark(vl), `${name}.vl`)}</div><div><p><code>${name}.vsp</code></p>${code(mark(vsp), `${name}.vsp`)}</div></div></dialog></article>`;
  }).join("\n")}
</div>
<p class="more">${page.examples.more}</p>
</section>
<section class="tint"><div class="wrap">
<h2>${platforms.title}</h2>
<div class="devices">
${[["web", "<span></span>"], ["phone"], ["term"], ["desktop", "<span></span>"], ["watch", "<span></span>"], ["car"]].map(([kind, part = ""], index) => {
    const [cursor, add, send] = kind === "term" ? ["_", "[+]", "[↑]"] : ["", "+", "↑"];
    return `<div><div class="${kind}" aria-hidden="true">${part}<p>${platforms.field}${cursor}</p><i>${add}</i><i>${send}</i></div>${platforms.items[index]}</div>`;
  }).join("\n")}
</div>
</div></section>
<section class="wrap" id="why">
<h2>${why.title}</h2>
<dl class="why">${why.items.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join("")}</dl>
<p class="more">${why.together}</p>
</section>
<section class="tint" id="editors"><div class="wrap">
<h2>${guide.title}</h2>
<p class="note">${guide.lead}</p>
<div class="tabs" role="tablist" aria-label="${guide.title}" hidden>${guide.tabs.map(({ name }, index) => `<button type="button" role="tab" id="tab-${index}" aria-controls="panel-${index}">${name}</button>`).join("")}</div>
${guide.tabs.map(({ name, link, english, steps }, index) => `<div class="panel" id="panel-${index}"><h3>${name}</h3>
<ol>${steps.map(([text, command]) => `<li><p>${text}</p>${command && copyable(command)}</li>`).join("")}</ol>
<p><a href="${link}">${guide.more}${english}<span class="hidden">: ${name}</span></a></p></div>`).join("\n")}
<p class="copy-status" role="status"></p>
</div></section>
<section id="parser"><div class="wrap split">
<div><h2>${parser.title}</h2><p>${parser.lead}</p><p class="row"><a href="https://www.npmjs.com/package/@viewspec/core">@viewspec/core</a> <a href="https://www.npmjs.com/org/viewspec">${parser.packages}</a> <a href="${docs.vl}">.vl ${parser.grammar}</a> <a href="${docs.vsp}">.vsp ${parser.grammar}</a></p></div>
<div>${code(`${escape(parserSample)}\n<mark>${escape(parserOutput)}</mark>`, parser.title)}</div>
</div></section>
<section class="tint" id="faq"><div class="wrap split">
<h2>${faq.title}</h2>
<div class="faq">${faq.items.map(([question, answer]) => `<details><summary><h3>${question}</h3></summary><p>${answer}</p></details>`).join("\n")}</div>
</div></section>
</main>
<footer class="wrap row">${page.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(" ")}</footer>
<script>
let timer;
for (const button of document.querySelectorAll("[data-copy]")) button.addEventListener("click", async () => {
  const status = button.closest("section").querySelector(".copy-status");
  clearTimeout(timer);
  for (const other of document.querySelectorAll(".copy-status")) other.textContent = "";
  const copied = await navigator.clipboard.writeText(button.dataset.copy).then(() => true, () => false);
  if (!copied) getSelection().selectAllChildren(button.previousElementSibling.firstChild);
  status.textContent = copied ? ${JSON.stringify(page.copied)} : ${JSON.stringify(page.copyFailed)};
  if (copied) timer = setTimeout(() => { status.textContent = ""; }, 4000);
});
{
  const tabs = [...document.querySelectorAll("[role=tab]")];
  const select = (chosen) => tabs.forEach((tab) => {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    tab.ariaSelected = tab === chosen;
    tab.tabIndex = tab === chosen ? 0 : -1;
    panel.hidden = tab !== chosen;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
  });
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
      if (next === undefined || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const chosen = tabs.at(next % tabs.length);
      select(chosen);
      chosen.focus();
    });
  });
  select(tabs[0]);
  tabs[0].parentElement.hidden = false;
}
for (const button of document.querySelectorAll("[data-open]")) button.addEventListener("click", () => document.getElementById(button.dataset.open).showModal());
{
  const area = document.getElementById("message");
  const send = area.parentElement.querySelector("span:last-of-type");
  const update = () => {
    area.style.height = "auto";
    area.style.height = area.scrollHeight + "px";
    send.classList.toggle("off", !area.value.trim());
  };
  area.addEventListener("input", update);
  addEventListener("resize", update);
  addEventListener("pageshow", update);
  document.fonts.ready.then(update);
  update();
}
</script>
</body>
</html>
`;
}

for (const language of languages) writeFileSync(`dist${content[language].path}index.html`, render(language));

const alternates = languages.map((language) => `<xhtml:link rel="alternate" hreflang="${language}" href="${site}${content[language].path}"/>`).join("");
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${languages.map((language) => `<url><loc>${site}${content[language].path}</loc>${alternates}</url>`).join("\n")}
</urlset>
`);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);

const raw = "https://raw.githubusercontent.com/viewspec/viewspec/main";
writeFileSync("dist/llms.txt", `# ViewSpec

> ${content.en.description}

- [Skill for writing and building](${raw}/skills/viewspec/SKILL.md): start here. Install it with \`npx skills add viewspec/viewspec\`.
- [ViewLayout](${raw}/docs/viewlayout-spec.md): every word of \`.vl\`, which says which elements go where and how
- [ViewSpec](${raw}/docs/viewspec-spec.md): every word of \`.vsp\`, which says behavior and function
- [Agent guide](${raw}/docs/agents/agent-guide.md): how to read both files
- [Examples](${raw}/examples/patterns/README.md): ten patterns that are hard to explain

## Questions

${content.en.faq.items.map(([question, answer]) => `### ${question}\n\n${answer.replace(/<\/?code>/g, "`").replace(/<[^>]+>/g, "")}`).join("\n\n")}
`);

await buildLive();
