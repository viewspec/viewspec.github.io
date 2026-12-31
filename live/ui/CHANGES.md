# Changes from shadcn/ui

Sources are under `apps/v4/` at the commit in `LICENSE.md`. Components come from `registry/bases/base/ui/`, styles from `registry/styles/`.

- All component files: `IconPlaceholder` is the named `lucide-react` icon.
- All files: imports are relative, and every file sits in this folder.
- `drawer.tsx`: the `radix` one (vaul), because the drawer demo is the radix one.
- `sidebar.tsx`: writes no cookie.
- `sonner.tsx`: no `next-themes`; the theme is `system`.
- `use-mobile.ts`, `use-highlighted-code.ts`, `highlighter.tsx`: from `registry/bases/base/hooks/` and `lib/`.
- `ai.ts`, `message-animations.ts`: from `lib/`.
- `message-animated.tsx`, `language-selector.tsx`: from `components/`, using the components here (`message-animated` used the radix ones).
- `style-nova.css`, `style-rhea.css`: no React Aria or translucent menu sections; the sections of `style-nova.css` that already existed are unchanged.
- `../nova.css`, `../rhea.css`: one stylesheet for each style, so a page loads only its own.
- `chart.tsx`: unchanged; a `theme` entry in a chart config looks for a `.dark` class, which these pages do not set.

## Licenses added with `pnpm patch` (`patches/`)

These packages ship without a license file.

- `embla-carousel`, `embla-carousel-react`, `embla-carousel-reactive-utils` 8.5.2: <https://raw.githubusercontent.com/davidjerleke/embla-carousel/v8.5.2/LICENSE>
- `@hugeicons/core-free-icons` 1.2.1: `LICENSE.md` of the same package at 4.5.2, <https://registry.npmjs.org/@hugeicons/core-free-icons/-/core-free-icons-4.5.2.tgz>
- `@ai-sdk/provider-utils` 5.0.99: <https://raw.githubusercontent.com/vercel/ai/%40ai-sdk%2Fprovider-utils%405.0.99/LICENSE>

## Changes to each demo (`live/components/`, `live/cards/`)

The components are the `base` demos named like the example, except `drawer` and `toast` (the `radix` `drawer-demo` and `sonner-demo`) and `direction` (`base/card-rtl`). The cards are `app/(app)/(root)/cards/` (`distribute-track` is `empty-distribute-track`). Every file imports from `../ui/`, exports `word`, and renders the demo inside a wrapper that centers it. Cards, and demos from `base-rhea`, export `style = "rhea"`. A file not named here has no other change.

- `aspect-ratio`: `next/image` is `<img>`; the photo is our drawing.
- `attachment`: the photos are our drawing.
- `avatar`, `message`, `sidebar`: the avatars are our drawings.
- `breadcrumb`: an unused `next/link` import is gone.
- `chart`: base `card` and `chart` instead of `new-york-v4`; a `w-full max-w-3xl min-w-0` box around the demo.
- `navigation-menu`: `next/link` is `<a>`; a docs link opens the "Next screen" page; the first panel is no wider than the frame.
- `popover`: the popup is no wider than the room it has.
- `questionnaire`, `toast`: render the `Toaster`.
- `questionnaire`: a `w-full max-w-md min-w-0` box around the demo.
- Every card: a `w-full max-w-sm` box around it.
- `sidebar`: no centering wrapper; `minWidth = 768` asks for a desktop-wide frame.
- `drawer`: `minHeight = 550` asks for a tall frame.
- `collapsible`, `data-table`, `input`, `message-scroller`, `skeleton`, `tabs`, `ui-elements`: a wrapper gives the width, or lets a wider demo scroll sideways.
- `contribution-history`, `dividend-income`: the chart and the "Savings Plan" card show at every width; upstream hides them below a breakpoint that a frame never reaches.
