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
import { Button } from "@workspace/ui/components/button"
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
pnpm --filter @workspace/ui exec playwright install chromium   # once per machine
pnpm --filter @workspace/ui storybook                          # http://localhost:6006
pnpm test                                                      # run stories as tests
```
