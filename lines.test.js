import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { parseViewSpec } from "@viewspec/core";

/** Success lines with no visible result on their screen: `"<group>/<name>: <key>": "<reason>"`. */
const exempt = {
  "screens/create-product: createProduct success invalidate Products":
    "The screen shows no list of Products, and success leaves it for Product Detail.",
};

/** The lines of a .vsp that need a browser test, each named as a test title must contain it. */
function lineKeys(source) {
  const keys = [];
  for (const node of parseViewSpec(source).nodes) {
    const [, name] = node.text.split(" ");
    if (["when", "show", "disable"].includes(node.keyword)) keys.push(node.text);
    if (node.keyword === "form") {
      for (const field of node.children) {
        for (const validation of field.children.filter((child) => child.keyword === "validation")) {
          keys.push(...validation.children.map((rule) => `${field.text.split(" ")[1]} validation ${rule.text}`));
        }
      }
    }
    if (node.keyword === "action") {
      for (const block of node.children) {
        if (block.keyword === "success") {
          keys.push(...block.children.filter((line) => line.keyword !== "persist").map((line) => `${name} success ${line.text}`));
        }
        if (block.keyword === "exception") keys.push(...block.children.map((line) => `${name} exception ${line.text}`));
      }
    }
  }
  return keys;
}

/** `min 8` must not count for `min 80`, nor `name validation` for `userName validation`. */
const names = (title, key) => {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w])${escaped}(?![\\w])`).test(title);
};

let listed;
/** The titles of the browser tests that run, by spec path under `e2e/`, as Playwright itself lists them. */
function testTitles() {
  if (listed) return listed;
  const { stdout, stderr } = spawnSync(
    process.execPath,
    [resolve("node_modules/@playwright/test/cli.js"), "test", "--list", "--reporter=json"],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  assert.ok(stdout.startsWith("{"), stderr || stdout);
  const report = JSON.parse(stdout);
  assert.deepEqual(report.errors.map((error) => error.message), [], "playwright test --list");
  listed = new Map();
  const collect = (suite) => {
    const titles = listed.get(suite.file) ?? [];
    for (const spec of suite.specs ?? []) {
      const skipped = spec.tests.every((entry) => entry.annotations.some(({ type }) => type === "skip" || type === "fixme"));
      if (!skipped) titles.push(spec.title);
    }
    listed.set(suite.file, titles);
    (suite.suites ?? []).forEach(collect);
  };
  report.suites.forEach(collect);
  return listed;
}

/** shadcn/ui examples share one runner, which titles each `when` line `<group>/<name>: <line>`. */
const shared = ["components", "cards"];

for (const group of shared) {
  if (!existsSync(`live/${group}`)) continue;
  for (const file of readdirSync(`live/${group}`).filter((entry) => entry.endsWith(".tsx"))) {
    const id = `${group}/${file.slice(0, -".tsx".length)}`;
    test(`every when line of ${id}.vsp has a browser test`, () => {
      const titles = testTitles().get("shadcn.spec.js") ?? [];
      const missing = parseViewSpec(readFileSync(`examples/${id}.vsp`, "utf8")).nodes
        .filter((node) => node.keyword === "when" && !titles.includes(`${id}: ${node.text}`))
        .map((node) => node.text);
      assert.deepEqual(missing, [], `e2e/shadcn.spec.js lacks a test titled "${id}: <line>" for these lines`);
    });
  }
}

for (const group of ["screens", "patterns"]) {
  if (!existsSync(`live/${group}`)) continue;
  for (const file of readdirSync(`live/${group}`).filter((entry) => entry.endsWith(".tsx"))) {
    const name = file.slice(0, -".tsx".length);
    test(`every line of ${group}/${name}.vsp has a browser test`, () => {
      const spec = `${group}/${name}.spec.js`;
      assert.ok(existsSync(`e2e/${spec}`), `missing e2e/${spec}`);
      const titles = testTitles().get(spec) ?? [];
      const missing = lineKeys(readFileSync(`examples/${group}/${name}.vsp`, "utf8"))
        .filter((key) => !exempt[`${group}/${name}: ${key}`] && !titles.some((title) => names(title, key)));
      assert.deepEqual(missing, [], `no test title in e2e/${spec} contains these lines`);
    });
  }
}
