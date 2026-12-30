# viewspec.github.io

The website of [ViewSpec](https://github.com/viewspec/viewspec), in English and Korean.

- `content.js`: the text in both languages
- `examples/`: the files behind the examples, copied from the main repository's release tag by `node scripts/copy-examples.js`
- `build.js`: checks the examples, draws the wireframes, and writes the pages to `dist/`

```bash
pnpm install
pnpm test
npx serve dist
```

A push to `main` publishes the site.
