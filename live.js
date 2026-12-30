import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseViewLayout } from "@viewspec/core";
import { build } from "esbuild";
import { groups } from "./groups.js";
import { escape } from "./page.js";

const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";

/** Every `live/<group>/<name>.tsx`, as `<group>/<name>`. */
export const screens = () =>
  groups
    .filter((group) => existsSync(`live/${group}`))
    .flatMap((group) => readdirSync(`live/${group}`)
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => `${group}/${file.slice(0, -".tsx".length)}`));

/** The entry of each screen, which mounts its default export, kept in memory. */
const entries = {
  name: "live-entries",
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /^live:/ }, ({ path }) => ({ path: path.slice("live:".length), namespace: "live" }));
    onLoad({ filter: /.*/, namespace: "live" }, ({ path }) => ({
      contents: `import Screen from "./live/${path}.tsx";\nimport { mount } from "./live/lib/mount.tsx";\nmount(Screen);\n`,
      resolveDir: process.cwd(),
    }));
  },
};

const title = (example) => parseViewLayout(readFileSync(`examples/${example}.vl`, "utf8")).nodes
  .find((node) => node.keyword === "screen").tokens[0].quoted;

/** The shadcn/ui style a screen asks for with `export const style = "...";`. */
const style = (example) => readFileSync(`live/${example}.tsx`, "utf8").match(/^export const style = "(.*)";$/m)?.[1] ?? "nova";

/** shadcn/ui's notice, then the name, license id, and license text of every package in the bundle or imported by `live/styles.css`. */
function notices(metafile) {
  const bundled = Object.values(metafile.outputs)
    .flatMap(({ inputs }) => Object.entries(inputs))
    .filter(([, { bytesInOutput }]) => bytesInOutput > 0)
    .map(([path]) => path.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]);
  const styles = [...readFileSync("live/styles.css", "utf8").matchAll(/^@import "((?:@[^/"]+\/)?[^./"][^/"]*)/gm)]
    .map(([, name]) => `node_modules/${name}`);
  const packages = [...new Set([...bundled, ...styles].filter(Boolean))].sort().map((folder) => {
    const { name, version, license } = JSON.parse(readFileSync(`${folder}/package.json`, "utf8"));
    const file = readdirSync(folder).find((entry) => /^licen[cs]e/i.test(entry));
    if (!license || !file) throw new Error(`${name}@${version} ships in dist/live/ without a license id and a license file`);
    return `${name} ${version} (${license})\n\n${readFileSync(`${folder}/${file}`, "utf8").trim()}\n`;
  });
  return [readFileSync("live/ui/LICENSE.md", "utf8"), ...packages].join(`\n${"-".repeat(72)}\n\n`);
}

/** Writes the live screens to `dist/live/`, with their shared scripts and one stylesheet per shadcn/ui style. */
export async function buildLive() {
  const examples = screens();
  const { metafile } = await build({
    metafile: true,
    entryPoints: examples.map((example) => ({ in: `live:${example}`, out: example })),
    outdir: "dist/live/assets",
    bundle: true,
    format: "esm",
    splitting: true,
    minify: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    chunkNames: "chunks/[name]-[hash]",
    plugins: [entries],
    logLevel: "warning",
  });
  for (const name of ["nova", "rhea"]) {
    execFileSync(
      process.execPath,
      ["node_modules/@tailwindcss/cli/dist/index.mjs", "-i", `live/${name}.css`, "-o", `dist/live/assets/live-${name}.css`, "--minify"],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
  }
  for (const example of examples) {
    mkdirSync(`dist/live/${example}`, { recursive: true });
    writeFileSync(`dist/live/${example}/index.html`, `<!doctype html>
<html lang="en" class="style-${style(example)}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escape(title(example))}</title>
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="/live/assets/live-${style(example)}.css">
<script type="module" src="/live/assets/${example}.js"></script>
</head>
<body>
<div id="root" class="isolate"></div>
</body>
</html>
`);
  }
  writeFileSync("dist/third-party-notices.txt", notices(metafile));
}
