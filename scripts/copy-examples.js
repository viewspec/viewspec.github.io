import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: { check: { type: "boolean" }, dir: { type: "string", default: "examples" }, from: { type: "string" } },
});

/** Upstream folders under examples/ with their own group; every other folder is a screen. */
const groups = { "patterns": "patterns", "shadcn/components": "components", "shadcn/home": "cards" };

/** The tag's examples as a map from `<group>/<file name>` to contents. */
async function load() {
  const temporary = mkdtempSync(join(tmpdir(), "copy-examples-"));
  try {
    let archive = values.from;
    if (!archive) {
      const version = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).dependencies["@viewspec/core"];
      const response = await fetch(`https://codeload.github.com/viewspec/viewspec/tar.gz/refs/tags/v${version}`);
      if (!response.ok) throw new Error(`download of tag v${version}: ${response.status}`);
      archive = join(temporary, "tag.tar.gz");
      writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
    }
    execFileSync("tar", ["-xzf", resolve(archive), "-C", temporary]);
    const root = readdirSync(temporary, { withFileTypes: true }).find((entry) => entry.isDirectory());
    const source = join(temporary, root.name, "examples");
    const files = new Map();
    for (const path of readdirSync(source, { recursive: true })) {
      if (!/\.(vl|vsp)$/.test(path)) continue;
      const target = `${groups[dirname(path)] ?? "screens"}/${basename(path)}`;
      if (files.has(target)) throw new Error(`two examples are named ${target}`);
      files.set(target, readFileSync(join(source, path)));
    }
    return files;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

const files = await load();

/** The files under --dir, without dotfiles, as paths from --dir. */
const list = () =>
  readdirSync(values.dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => relative(values.dir, join(entry.parentPath, entry.name)));

if (values.check) {
  const present = new Set(list());
  const problems = [
    ...[...files].flatMap(([path, contents]) => {
      if (!present.has(path)) return [`missing: ${path}`];
      return contents.equals(readFileSync(join(values.dir, path))) ? [] : [`different: ${path}`];
    }),
    ...[...present].filter((path) => !files.has(path)).map((path) => `extra: ${path}`),
  ];
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  }
} else {
  for (const [path, contents] of files) {
    mkdirSync(join(values.dir, dirname(path)), { recursive: true });
    writeFileSync(join(values.dir, path), contents);
  }
  for (const path of list()) {
    if (/\.(vl|vsp)$/.test(path) && !files.has(path)) rmSync(join(values.dir, path));
  }
}
