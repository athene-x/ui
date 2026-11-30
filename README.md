# athene-x-ui

A React component library built on [Base UI](https://base-ui.com) and Tailwind CSS v4, served as a [shadcn](https://ui.shadcn.com) registry.

- `packages/ui`: the components, hooks, tokens and themes (`@athene-x/ui`), with Storybook.
- `apps/web`: a Next.js demo app that uses the components and serves the registry.

## Using components

Inside this monorepo, import from the `ui` package:

```tsx
import { Button } from "@athene-x/ui/components/button"
```

Other projects install components from the registry (see [Registry](#registry)).

## Components

76 components, each with stories in `packages/ui/src/components/<name>.stories.tsx`.

| Group                 | Components                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Basics                | `alert`, `aspect-ratio`, `avatar`, `badge`, `direction`, `empty`, `kbd`, `label`, `separator`, `skeleton`, `spinner`                                                                 |
| Actions               | `button`, `button-group`, `toggle`, `toggle-group`                                                                                                                                   |
| Form controls         | `checkbox`, `field`, `file-upload`, `input`, `input-group`, `input-otp`, `masked-input`, `native-select`, `number-field`, `radio-group`, `slider`, `switch`, `tag-input`, `textarea` |
| Dates and time        | `calendar`, `date-picker`, `time-picker`                                                                                                                                             |
| Pickers and menus     | `combobox`, `command`, `context-menu`, `dropdown-menu`, `menubar`, `navigation-menu`, `select`                                                                                       |
| Overlays              | `alert-dialog`, `dialog`, `drawer`, `hover-card`, `popover`, `sheet`, `toast`, `tooltip`                                                                                             |
| Layout and navigation | `accordion`, `breadcrumb`, `card`, `collapsible`, `item`, `page-header`, `pagination`, `resizable`, `scroll-area`, `sidebar`, `stepper`, `tabs`                                      |
| Data display          | `carousel`, `chart`, `data-table`, `description-list`, `progress`, `table`, `timeline`                                                                                               |
| Planning              | `gantt`, `kanban`                                                                                                                                                                    |
| Chat and AI           | `attachment`, `bubble`, `code-block`, `marker`, `message`, `message-scroller`, `questionnaire`, `trace`                                                                              |

Themes: `theme-bold`, `theme-editorial`, `theme-soft` (see [Themes](#themes)).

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
