import { existsSync, readdirSync, readFileSync } from "node:fs";

/** The examples of `examples/` and `live/`, shared by `gallery.test.js` and `gallery.spec.js`. */

export const repo = "https://github.com/viewspec/viewspec";
export const version = JSON.parse(readFileSync("package.json", "utf8")).dependencies["@viewspec/core"];

export const groups = ["screens", "patterns", "components", "cards"];
export const languages = [
  { language: "en", root: "/" },
  { language: "ko", root: "/ko/" },
];

/** The folder of the tag that a group was copied from. The folders of the screens are not kept. */
const upstream = { patterns: "patterns", components: "shadcn/components", cards: "shadcn/home" };

export const examples = groups.flatMap((group) =>
  readdirSync(`examples/${group}`)
    .filter((file) => file.endsWith(".vsp"))
    .map((file) => file.slice(0, -".vsp".length))
    .sort()
    .map((name) => {
      const files = [`${name}.vl`, ...(existsSync(`examples/${group}/${name}.mobile.vl`) ? [`${name}.mobile.vl`] : []), `${name}.vsp`];
      const read = (file) => readFileSync(`examples/${group}/${file}`, "utf8");
      return {
        id: `${group}/${name}`,
        group,
        name,
        title: read(`${name}.vl`).match(/^screen "(.*)"$/m)[1],
        files: Object.fromEntries(files.map((file) => [file, read(file)])),
        exceptions: exceptionNames(read(`${name}.vsp`)),
        source: group in upstream ? `${repo}/blob/v${version}/examples/${upstream[group]}/${name}.vsp` : undefined,
      };
    }),
);

/** The names listed under each `exception` of a `.vsp`. */
function exceptionNames(vsp) {
  const blocks = [...vsp.matchAll(/^( +)exception\n((?:\1 .*(?:\n|$))+)/gm)];
  return [...new Set(blocks.flatMap(([, indent, block]) => [...block.matchAll(new RegExp(`^${indent}  (\\w+)$`, "gm"))].map(([, name]) => name)))];
}

/** An example has a page when its live screen exists. */
export const withPage = examples.filter(({ id }) => existsSync(`live/${id}.tsx`));
