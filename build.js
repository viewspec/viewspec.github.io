import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parseViewLayout, parseViewSpec, validatePair } from "@viewspec/core";
import { renderWireframe } from "@viewspec/renderer-svg";
import { content } from "./content.js";

const site = "https://viewspec.github.io";
const repo = "https://github.com/viewspec/viewspec";
const languages = Object.keys(content);

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/ko", { recursive: true });
mkdirSync("dist/wireframes");
cpSync("static", "dist", { recursive: true });

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const read = (file) => readFileSync(`examples/${file}`, "utf8");

function highlight(source) {
  return source.trimEnd().split("\n").map((line) => {
    const [, indent, word, rest] = line.match(/^(\s*)(\S*)(.*)$/);
    const marked = rest.replace(/("(?:\\"|[^"])*")|([a-z]+=)|([^"]+?(?=[a-z]+=|"|$))/g, (part, text, name) =>
      text ? `<i>${escape(text)}</i>` : name ? `<u>${name}</u>` : escape(part));
    return `${indent}<b>${escape(word)}</b>${marked}`;
  }).join("\n");
}

const code = (source) => `<pre tabindex="0"><code>${source}</code></pre>`;

/** Reads a pair of examples, stops the build when it has a mistake, and draws its wireframe. */
function loadExample(name) {
  const [vl, vsp] = [read(`${name}.vl`), read(`${name}.vsp`)];
  const layout = parseViewLayout(vl);
  const spec = parseViewSpec(vsp);
  const problems = [...layout.diagnostics, ...spec.diagnostics, ...validatePair(spec, layout)];
  if (problems.length > 0) throw new Error(`${name}: ${problems[0].message}`);
  const svg = renderWireframe(layout);
  writeFileSync(`dist/wireframes/${name}.svg`, svg);
  const [, width, height] = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  return { vl, vsp, width: Math.round(width), height: Math.round(height) };
}

const mistake = 'screen "Login"\n\nView\n  Buton "Continue"\n';
const { line, column, code: rule, message } = parseViewLayout(mistake).diagnostics[0];

const parserSample = `import { parseViewLayout } from "@viewspec/core";

const layout = parseViewLayout(\`screen "Login"

View
  Buton "Continue"
\`);

console.log(layout.screen);
console.log(layout.diagnostics[0].fix);`;
const parsed = parseViewLayout(mistake);
const parserOutput = `${parsed.screen}\n${JSON.stringify(parsed.diagnostics[0].fix, null, 2)}`;

function render(language) {
  const page = content[language];
  const { hero, platforms, files, examples, why, flow, install, tools, parser, faq, contribute } = page;
  const url = site + page.path;
  const copyable = (text) => `<div class="copy">${code(escape(text))}<button type="button" data-copy="${escape(text)}">${page.copy}</button></div>`;
  const composer = loadExample("message-composer");

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${site}/#site`, name: "ViewSpec", url: `${site}/`, inLanguage: languages },
      {
        "@type": "SoftwareApplication",
        name: "ViewSpec",
        description: page.description,
        url,
        image: `${site}/og.png`,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "macOS, Linux, Windows",
        license: "https://opensource.org/license/mit",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        sameAs: [repo, "https://www.npmjs.com/package/@viewspec/cli"],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: language,
        mainEntity: faq.items.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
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
<meta property="og:image" content="${site}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ViewSpec: pin=bottom-right">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ff8a3d">
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans${language === "ko" ? "+KR" : ""}:wght@400;600;700&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans${language === "ko" ? "+KR" : ""}:wght@400;600;700&display=swap"></noscript>
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>
</head>
<body>
<a class="skip" href="#main">${page.skip}</a>
<header class="top"><div class="wrap bar">
<a class="brand" href="${page.path}"><img src="/logo.svg" alt="" width="32" height="32">ViewSpec</a>
<nav>${page.nav.map(([href, text]) => `<a href="${href}">${text}</a>`).join("")}</nav>
${languages.filter((other) => other !== language).map((other) => `<a class="lang" href="${content[other].path}" hreflang="${other}" lang="${other}">${content[other].name}</a>`).join("")}
</div></header>
<main id="main">
<div class="hero">
<div class="wrap intro">
<h1>${hero.title}</h1>
<div>
<p>${hero.lead}</p>
<p class="actions"><a class="solid" href="#install">${hero.start}</a><a href="${repo}">${hero.github}</a></p>
</div>
</div>
<div class="wrap demo">
<figure class="said"><figcaption>${hero.saidLabel}</figcaption><blockquote>${hero.said}</blockquote></figure>
<figure class="written"><figcaption>${hero.writtenLabel}</figcaption>${code(highlight(composer.vl.split("View\n")[1].replace(/^  /gm, "").replace(/^Form\n/, "").replace(' label=hidden placeholder="Ask anything"', "").replace(/^  /gm, "")).replace(/<u>(pin|lines)=<\/u>([\w-]+)/g, "<mark>$1=$2</mark>"))}</figure>
<div class="live"><label for="message">${hero.liveLabel}</label>
<div class="field"><textarea id="message" rows="1" placeholder="${hero.field}">${hero.draft}</textarea>
<button type="button" aria-label="${hero.add}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" aria-label="${hero.send}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></div></div>
</div>
</div>
<section class="wrap split">
<div><h2>${platforms.title}</h2><p>${platforms.text}</p></div>
<figure class="devices">
<div><div class="web"><span></span><p>${platforms.field}</p><i>+</i><i>↑</i></div>${platforms.items[0]}</div>
<div><div class="phone"><p>${platforms.field}</p><i>+</i><i>↑</i></div>${platforms.items[1]}</div>
<div><div class="term"><p>${platforms.field}<span>_</span></p><i>[+]</i><i>[↑]</i></div>${platforms.items[2]}</div>
<figcaption>${platforms.note}</figcaption>
</figure>
</section>
<section class="wrap" id="examples">
<div class="head"><h2>${examples.title}</h2><p>${examples.lead}</p></div>
<div class="files"><h3>${files.title}</h3><p><code>.vl</code> ${files.vl}</p><p><code>.vsp</code> ${files.vsp}</p></div>
<div class="examples">
${examples.items.map(([name, title, said, words]) => {
    const { vl, vsp, width, height } = loadExample(name);
    for (const word of words.flatMap((item) => item.split(/ (?=pin=|width=)/))) {
      if (![vl, vsp].some((source) => source.includes(word))) throw new Error(`${name} does not contain ${word}`);
    }
    return `<article id="${name}">
<a class="frame" href="/wireframes/${name}.svg"><img src="/wireframes/${name}.svg" alt="${examples.alt} ${title}" width="${width}" height="${height}" loading="lazy"></a>
<h3>${title}</h3>
<p>“${said}”</p>
<p class="words">${examples.words} ${words.map((word) => `<code>${escape(word)}</code>`).join(" ")}</p>
<details><summary>${examples.open}</summary><p><code>${name}.vl</code></p>${code(highlight(vl))}<p><code>${name}.vsp</code></p>${code(highlight(vsp))}</details>
</article>`;
  }).join("\n")}
</div>
<p class="more">${examples.more}</p>
</section>
<section class="tint" id="why"><div class="wrap">
<div class="head"><h2>${why.title}</h2><div>${why.text.map((text) => `<p>${text}</p>`).join("")}</div></div>
<div class="scroll" tabindex="0" role="region" aria-label="${why.title}"><table>
<thead><tr>${why.head.map((cell) => (cell ? `<th scope="col">${cell}</th>` : "<td></td>")).join("")}</tr></thead>
<tbody>${why.rows.map(([name, ...cells]) => `<tr><th scope="row">${name}</th>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("\n")}</tbody>
</table></div>
<p class="together">${why.together}</p>
</div></section>
<section class="wrap" id="how">
<div class="head"><h2>${flow.title}</h2><p>${flow.lead}</p></div>
<ol class="steps">${flow.steps.map(([title, text, command]) => `<li><h3>${title}</h3><p>${text}</p>${copyable(command)}</li>`).join("\n")}</ol>
</section>
<section class="install" id="install"><div class="wrap split">
<div><h2>${install.title}</h2><p>${install.text}</p><p>${install.agent}</p></div>
${copyable("npm install --global @viewspec/cli\nviewspec init screens/login --template form\nviewspec preview screens/login.vl")}
</div></section>
<section class="wrap" id="tools">
<div class="head"><h2>${tools.title}</h2><p>${tools.lead}</p></div>
<div class="split">
<dl>${tools.editors.map(([name, href, text]) => `<div><dt><a href="${href}">${name}</a></dt><dd>${text}</dd></div>`).join("\n")}</dl>
<div><p>${tools.mistakes}</p>${code(highlight(mistake).replace("<b>Buton</b>", '<b class="wrong">Buton</b>'))}${code(escape(`$ viewspec check login.vl\nlogin.vl:${line}:${column} ${rule} ${message}`))}</div>
</div>
</section>
<section class="wrap" id="parser">
<div class="head"><h2>${parser.title}</h2><p>${parser.lead}</p></div>
<div class="split">
<dl>${parser.packages.map(([name, text]) => `<div><dt><a href="https://www.npmjs.com/package/${name}">${name}</a></dt><dd>${text}</dd></div>`).join("\n")}</dl>
<div>${code(escape(parserSample))}<p>${parser.output}</p>${code(escape(parserOutput))}</div>
</div>
<p class="more">${parser.grammar}</p>
</section>
<section class="tint" id="faq"><div class="wrap split">
<h2>${faq.title}</h2>
<div class="faq">${faq.items.map(([question, answer], index) => `<details${index < 4 ? " open" : ""}><summary><h3>${question}</h3></summary><p>${answer}</p></details>`).join("\n")}</div>
</div></section>
<section class="contribute"><div class="wrap split">
<div><h2>${contribute.title}</h2><p>${contribute.text}</p></div>
<ul>${contribute.links.map(([href, text]) => `<li><a href="${href}">${text}</a></li>`).join("")}</ul>
</div></section>
</main>
<footer class="wrap"><p>${page.footer}</p><p><a href="${repo}">GitHub</a> <a href="https://www.npmjs.com/org/viewspec">npm</a> <a href="${repo}/blob/main/CHANGELOG.md">Changelog</a></p></footer>
<script>
for (const button of document.querySelectorAll("[data-copy]")) button.addEventListener("click", async () => {
  await navigator.clipboard.writeText(button.dataset.copy);
  button.textContent = ${JSON.stringify(page.copied)};
  setTimeout(() => { button.textContent = ${JSON.stringify(page.copy)}; }, 2000);
});
{
  const area = document.getElementById("message");
  const grow = () => { area.style.height = "auto"; area.style.height = area.scrollHeight + "px"; };
  area.addEventListener("input", grow);
  addEventListener("resize", grow);
  document.fonts.ready.then(grow);
  grow();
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
- [ViewLayout](${raw}/docs/viewlayout-spec.md): every word of \`.vl\`, which says what a screen shows
- [ViewSpec](${raw}/docs/viewspec-spec.md): every word of \`.vsp\`, which says what a screen does
- [Agent guide](${raw}/docs/agents/agent-guide.md): how to read both files
- [Examples](${raw}/examples/patterns/README.md): ten patterns that are hard to explain

## Questions

${content.en.faq.items.map(([question, answer]) => `### ${question}\n\n${answer}`).join("\n\n")}
`);
