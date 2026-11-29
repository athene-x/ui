# shadcn/ui monorepo template

This is a Next.js monorepo template with shadcn/ui.

## Adding components

To add components to your app, run the following command at the root of your `web` app:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@athene-x/ui/components/button"
```

## Checks

Lint (oxlint), format (oxfmt) and type check run from the repo root:

```bash
pnpm check    # oxlint + tsc + tests in every package, then oxfmt --check
pnpm format   # let oxfmt fix formatting
```

Each package also has its own `pnpm check`. Lint rules live in `.oxlintrc.json` and formatting in `.oxfmtrc.json` at the root. Shared dependency versions live in the `catalog:` in `pnpm-workspace.yaml`.

## Storybook and tests

Storybook lives in `packages/ui`. Put each story next to its component (`button.stories.tsx` beside `button.tsx`). A story's `play` function is also its test: `@storybook/addon-vitest` runs every story in headless Chromium.

```bash
pnpm --filter @athene-x/ui exec playwright install chromium   # once per machine
pnpm --filter @athene-x/ui storybook                          # http://localhost:6006
pnpm test                                                      # run stories as tests
```

## Themes

Themes live in `packages/ui/src/themes/*.css` (`editorial`, `soft`, `bold`). Each one overrides the tokens from `globals.css` under `[data-theme="<name>"]`, with dark values under `.dark`.

- Import theme files **after** the tokens (`@athene-x/ui/globals.css` or the registry `tokens` item). A theme selector has the same specificity as `:root`, so the later rule wins.
- Set `data-theme` on `<html>`. A theme set on an inner element changes colors, radius, borders and shadows, but not fonts: `font-family` is resolved on `<html>` and inherited.
- Themes read fonts from `--font-app-serif`, `--font-app-rounded` and `--font-app-grotesk`. Load them in the app (the docs app uses `next/font`).

## Registry

`apps/web` serves a shadcn registry at `/r/*.json`, built from `packages/ui` by `pnpm --filter @athene-x/ui registry:build` (run automatically by `pnpm build` and `pnpm dev`). Set `REGISTRY_URL` to the public base URL when building for deployment.

```bash
npx shadcn add https://<docs-site>/r/button.json      # Button + tokens + utils
npx shadcn add https://<docs-site>/r/theme-bold.json  # a theme
```

`pnpm --filter @athene-x/ui registry:test` installs Button and a theme into a throwaway project and typechecks it (needs network).
