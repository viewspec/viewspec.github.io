import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseViewLayout, parseViewSpec, validatePair } from "@viewspec/core";
import { renderWireframe } from "@viewspec/renderer-svg";
import { content } from "./content.js";

export const site = "https://viewspec.github.io";
export const repo = "https://github.com/viewspec/viewspec";
export const npm = "https://www.npmjs.com/package/@viewspec/cli";
/** The released version that checks the examples. */
export const version = JSON.parse(readFileSync("package.json", "utf8")).dependencies["@viewspec/core"];
export const languages = Object.keys(content);

export const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Each line is a block that keeps its own newline, so a wrapped row can hang under its indent and copying gives the source. */
export function highlight(source) {
  return source.trimEnd().split("\n").map((line, index, lines) => {
    const [, indent, word, rest] = line.match(/^(\s*)(\S*)(.*)$/);
    const marked = rest.replace(/("(?:\\"|[^"])*")|([a-z]+=)|([^"]+?(?=[a-z]+=|"|$))/g, (part, text, name) =>
      text ? `<i>${escape(text)}</i>` : name ? `<u>${name}</u>` : escape(part));
    const end = index < lines.length - 1 ? "\n" : "";
    return `<span class="line" style="--indent:${indent.length}">${indent}<b>${escape(word)}</b>${marked}${end}</span>`;
  }).join("");
}

/** A named block can scroll sideways, so the keyboard must reach it. */
export const code = (source, name) => `<pre${name ? ` tabindex="0" role="group" aria-label="${name}"` : ""}><code>${source}</code></pre>`;

/** The groups drawn from shadcn/ui demos, whose buttons may do nothing, as in the original. */
const demoGroups = ["components", "cards"];

/**
 * Reads a pair of examples, stops the build when it has a mistake, and draws its wireframe to `dist/<drawing>`.
 * In a demo group, a button that the `.vsp` says nothing about is not a mistake.
 */
export function loadExample(group, name, drawing) {
  const read = (file) => readFileSync(`examples/${group}/${file}`, "utf8");
  const [vl, vsp] = [read(`${name}.vl`), read(`${name}.vsp`)];
  const layout = parseViewLayout(vl);
  const mobile = existsSync(`examples/${group}/${name}.mobile.vl`) ? read(`${name}.mobile.vl`) : undefined;
  const layouts = [{ fileName: `${name}.vl`, result: layout }, ...(mobile ? [{ fileName: `${name}.mobile.vl`, result: parseViewLayout(mobile) }] : [])];
  const spec = parseViewSpec(vsp);
  const problems = [...layouts.flatMap(({ result }) => result.diagnostics), ...spec.diagnostics, ...validatePair(spec, `${name}.vsp`, layouts)];
  const mistakes = demoGroups.includes(group) ? problems.filter((problem) => problem.code !== "vsp.button.unused") : problems;
  if (mistakes.length > 0) throw new Error(`${name}: ${mistakes[0].message}`);
  const svg = renderWireframe(layout);
  writeFileSync(`dist/${drawing}`, svg);
  const [, width, height] = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  return { vl, mobile, vsp, spec, width: Math.round(width), height: Math.round(height) };
}

/** Everything before `<body>`. `path` is the page's address below the language's root; `extra` ends the head. */
export function head({ language, title, description, path, extra }) {
  const url = site + content[language].path + path;
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}">
${languages.map((other) => `<link rel="alternate" hreflang="${other}" href="${site}${content[other].path}${path}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${site}/${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ViewSpec">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${language === "ko" ? "ko_KR" : "en_US"}">
<meta property="og:image" content="${site}/og-${language}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(`ViewSpec: ${content[language].hero.title.replaceAll("\u00a0", " ")}. TextArea "Message" lines=1-6, Button "Send" pin=bottom-right`)}">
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
${extra}
</head>`;
}

/** The skip link and top bar. On pages other than the first, the section links lead back to the first page. */
export function header(language, path) {
  const page = content[language];
  return `<a class="skip" href="#main">${page.skip}</a>
<header class="top"><div class="wrap bar">
<div class="id"><a class="brand" href="${page.path}"><img src="/logo.svg" alt="" width="32" height="32">ViewSpec</a><a class="version" href="${repo}/releases/tag/v${version}">v${version}</a></div>
<nav>${page.nav.map(([href, text]) => `<a href="${path && href === "#examples" ? `${page.path}examples/` : `${path ? page.path : ""}${href}`}">${text}</a>`).join("")}<a class="solid" href="${repo}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>${page.star}</a>${languages.filter((other) => other !== language).map((other) => `<a href="${content[other].path}${path}" hreflang="${other}" lang="${other}">${content[other].name}</a>`).join("")}</nav>
</div></header>`;
}

export const footer = (links) => `<footer class="wrap row">${links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(" ")}</footer>`;
