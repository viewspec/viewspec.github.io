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

The `components/` and `cards/` screens are the [shadcn/ui](https://github.com/shadcn-ui/ui) demos behind those examples, at commit `b37b8de86abf8da35698ac8a0249118959330ed6` (MIT, see `live/ui/LICENSE.md`). The components in `live/ui/` come from the same commit; `live/ui/CHANGES.md` lists what differs, in them and in each demo.

A screen in one of those two groups may also export `style = "rhea"` to use that shadcn/ui style (`live/rhea.css`) instead of `nova`. They share one browser test, `e2e/shadcn.spec.js`: each `.vl` text is on the screen, and each `when` line does what the original demo does, from the data in `e2e/shadcn/`. A screen that needs a desktop width, such as the sidebar, may export `minWidth = 768`: its page gives the frame at least that many pixels and scrolls it sideways, except on a phone. One that needs a tall frame, such as the drawer, may export `minHeight = 550`: its page's frame is at least that tall on every screen.

`patches/` adds the license file to the packages that ship without one, so that `dist/third-party-notices.txt` can hold it.

## Run

```bash
pnpm install
pnpm exec playwright install chromium
pnpm test
npx serve dist
```

`pnpm test` type-checks, runs the build tests (`node --test`, which downloads the release tag), and runs the browser tests.

A push to `main` publishes the site.
