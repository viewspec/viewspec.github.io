import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";

const version = JSON.parse(readFileSync("package.json", "utf8")).dependencies["@viewspec/core"];
const work = mkdtempSync(join(tmpdir(), "examples-test-"));
process.on("exit", () => rmSync(work, { recursive: true, force: true }));

/** Downloads the release tag, trying up to 3 times. */
async function fetchTag() {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`https://codeload.github.com/viewspec/viewspec/tar.gz/refs/tags/v${version}`);
      assert.ok(response.ok, `download of tag v${version}: ${response.status}`);
      const path = join(work, "tag.tar.gz");
      writeFileSync(path, Buffer.from(await response.arrayBuffer()));
      return path;
    } catch (error) {
      if (attempt === 3) throw error;
      await setTimeout(attempt * 1000);
    }
  }
}

/** One download for the whole file. A failed one is not kept, so the next test tries again. */
let download;
const tarball = () =>
  (download ??= fetchTag().catch((error) => {
    download = undefined;
    throw error;
  }));

function check(...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, ["scripts/copy-examples.js", "--check", ...args], { encoding: "utf8" });
  return { status, output: stdout + stderr };
}

test("examples/ holds the tag's examples in four groups and no loose files", () => {
  assert.deepEqual(readdirSync("examples").sort(), ["cards", "components", "patterns", "screens"]);
  const expected = { screens: [11, 10], patterns: [10, 10], components: [66, 66], cards: [15, 15] };
  for (const [group, [vl, vsp]] of Object.entries(expected)) {
    const counts = {};
    for (const file of readdirSync(`examples/${group}`)) counts[extname(file)] = (counts[extname(file)] ?? 0) + 1;
    assert.deepEqual(counts, { ".vl": vl, ".vsp": vsp }, group);
  }
});

test("the check passes on the committed examples", async () => {
  const { status, output } = check("--from", await tarball());
  assert.equal(status, 0, output);
});

test("writing removes the .vl and .vsp files the tag does not have, and keeps a dotfile", async () => {
  const from = await tarball();
  const dir = join(work, "stale");
  cpSync("examples", dir, { recursive: true });
  const stale = ["cards/not-in-the-tag.vl", "screens/not-in-the-tag.vsp"].map((file) => join(dir, file));
  for (const path of stale) writeFileSync(path, "");
  const dotfile = join(dir, "cards/.keep");
  writeFileSync(dotfile, "");
  const write = spawnSync(process.execPath, ["scripts/copy-examples.js", "--dir", dir, "--from", from], { encoding: "utf8" });
  assert.equal(write.status, 0, write.stderr);
  assert.deepEqual(stale.filter((path) => existsSync(path)), [], "files the tag does not have");
  assert.ok(existsSync(dotfile), "the dotfile stays");
  const { status, output } = check("--dir", dir, "--from", from);
  assert.equal(status, 0, output);
});

const faults = [
  ["changed", "patterns/chat.vl", (path) => appendFileSync(path, "\n")],
  ["missing", "screens/orders.mobile.vl", (path) => rmSync(path)],
  ["extra", "cards/not-in-the-tag.vl", (path) => writeFileSync(path, "")],
];

for (const [fault, file, apply] of faults) {
  test(`the check fails and names the ${fault} file`, async () => {
    const from = await tarball();
    const dir = join(work, fault);
    cpSync("examples", dir, { recursive: true });
    const before = check("--dir", dir, "--from", from);
    assert.equal(before.status, 0, before.output);
    apply(join(dir, file));
    const { status, output } = check("--dir", dir, "--from", from);
    assert.notEqual(status, 0, output);
    assert.ok(output.includes(basename(file)), output);
  });
}
