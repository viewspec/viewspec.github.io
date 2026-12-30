import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parseViewLayout } from "@viewspec/core";
import { content, examples } from "./content.js";
import { buildGallery } from "./gallery.js";
import { buildLive } from "./live.js";
import { code, escape, footer, head, header, highlight, languages, loadExample, npm, repo, site, version } from "./page.js";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/ko", { recursive: true });
mkdirSync("dist/wireframes");
cpSync("static", "dist", { recursive: true });
const font = "node_modules/pretendard/dist";
const fontOut = "dist/fonts/pretendard";
cpSync(`${font}/web/variable/pretendardvariable-dynamic-subset.css`, `${fontOut}/pretendardvariable-dynamic-subset.css`);
cpSync(`${font}/web/variable/woff2-dynamic-subset`, `${fontOut}/woff2-dynamic-subset`, { recursive: true });
cpSync(`${font}/LICENSE.txt`, `${fontOut}/LICENSE.txt`);

const firstPageExample = (name) => loadExample("patterns", name, `wireframes/${name}.svg`);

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
  const composer = firstPageExample("message-composer");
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

  return `${head({
    language,
    title: page.title,
    description: page.description,
    path: "",
    extra: `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`,
  })}
<body>
${header(language, "")}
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
    const { vl, vsp, width, height } = firstPageExample(name);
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
${footer(page.links)}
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

const paths = ["", ...buildGallery()];
const urls = paths.flatMap((path) => {
  const alternates = languages.map((language) => `<xhtml:link rel="alternate" hreflang="${language}" href="${site}${content[language].path}${path}"/>`).join("");
  return languages.map((language) => `<url><loc>${site}${content[language].path}${path}</loc>${alternates}</url>`);
});
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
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
