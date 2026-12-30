# viewspec.github.io

The website of [ViewSpec](https://github.com/viewspec/viewspec), in English and Korean.

- `content.js`: the text in both languages
- `examples/`: the files behind the examples, copied from the main repository's release tag (`v<@viewspec/core version>`) by `node scripts/copy-examples.js`; `--check` compares them with the tag
- `build.js`: checks the examples, draws the wireframes, and writes the pages to `dist/`
- `gallery.js`: the list at `/examples/` and one page per example
- `groups.js`: the groups of examples and their folders in the release tag
- `page.js`: what every page shares (head, header, footer, code highlighting)
- `live.js`: bundles the live screens to `dist/live/`
- `live/`: the live screens (`<group>/<name>.tsx`), their runtime (`lib/`), and the components (`ui/`)
- `e2e/`: browser tests of the live screens and the example pages

## Add a live screen

Add one file, `live/<group>/<name>.tsx`, named like the example in `examples/`. It exports the screen as `default`, `word` (a word from its `.vl` or `.vsp`, shown on its card), and `extraData = true` when it holds more data than the sample. The example then gets its page and leaves the "not here yet" list.

`pnpm test` also expects `e2e/<group>/<name>.spec.js`, where a test title names each `when`, `show`, and `disable` line, validation rule, and action result of the `.vsp` file, such as `email validation required`. `lines.test.js` lists the ones that are missing.

The components in `live/ui/` are copied from [shadcn/ui](https://github.com/shadcn-ui/ui) at commit `b37b8de86abf8da35698ac8a0249118959330ed6` (MIT, see `live/ui/LICENSE.md`).

## Run

```bash
pnpm install
pnpm exec playwright install chromium
pnpm test
npx serve dist
```

`pnpm test` type-checks, runs the build tests (`node --test`, which downloads the release tag), and runs the browser tests.

A push to `main` publishes the site.
