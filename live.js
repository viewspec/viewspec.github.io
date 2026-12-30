import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseViewLayout } from "@viewspec/core";
import { build } from "esbuild";

const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Every `live/<group>/<name>.tsx`, as `<group>/<name>`. */
const screens = () =>
  ["screens", "patterns", "components", "cards"]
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

/** Writes the live screens to `dist/live/`, with their shared scripts and one stylesheet. */
export async function buildLive() {
  const examples = screens();
  await build({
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
  execFileSync(
    process.execPath,
    ["node_modules/@tailwindcss/cli/dist/index.mjs", "-i", "live/styles.css", "-o", "dist/live/assets/live.css", "--minify"],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  for (const example of examples) {
    mkdirSync(`dist/live/${example}`, { recursive: true });
    writeFileSync(`dist/live/${example}/index.html`, `<!doctype html>
<html lang="en" class="style-nova">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escape(title(example))}</title>
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="/live/assets/live.css">
<script type="module" src="/live/assets/${example}.js"></script>
</head>
<body>
<div id="root" class="isolate"></div>
</body>
</html>
`);
  }
  cpSync("live/ui/LICENSE.md", "dist/third-party-notices.txt");
}
