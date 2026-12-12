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

77 components, each with stories in `packages/ui/src/components/<name>.stories.tsx`.

| Group                 | Components                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Basics                | `alert`, `aspect-ratio`, `avatar`, `badge`, `direction`, `empty`, `kbd`, `label`, `separator`, `skeleton`, `spinner`                                                                                   |
| Actions               | `button`, `button-group`, `toggle`, `toggle-group`                                                                                                                                                     |
| Form controls         | `checkbox`, `checkbox-group`, `field`, `file-upload`, `input`, `input-group`, `input-otp`, `masked-input`, `native-select`, `number-field`, `radio-group`, `slider`, `switch`, `tag-input`, `textarea` |
| Dates and time        | `calendar`, `date-picker`, `time-picker`                                                                                                                                                               |
| Pickers and menus     | `combobox`, `command`, `context-menu`, `dropdown-menu`, `menubar`, `navigation-menu`, `select`                                                                                                         |
| Overlays              | `alert-dialog`, `dialog`, `drawer`, `hover-card`, `popover`, `sheet`, `toast`, `tooltip`                                                                                                               |
| Layout and navigation | `accordion`, `breadcrumb`, `card`, `collapsible`, `item`, `page-header`, `pagination`, `resizable`, `scroll-area`, `sidebar`, `stepper`, `tabs`                                                        |
| Data display          | `carousel`, `chart`, `data-table`, `description-list`, `progress`, `table`, `timeline`                                                                                                                 |
| Planning              | `gantt`, `kanban`                                                                                                                                                                                      |
| Chat and AI           | `attachment`, `bubble`, `code-block`, `marker`, `message`, `message-scroller`, `questionnaire`, `trace`                                                                                                |

Themes: `theme-bold`, `theme-editorial`, `theme-soft` (see [Themes](#themes)).

## Component API

The same prop means the same thing on every component.

- **`variant` is the color or emphasis,** such as `destructive`, `success` or `warning`. Button, Alert, Card, Badge, Progress, Timeline and the rest each take the values that make sense for them. Badge also has `appearance` for how strongly it's filled: `soft`, `solid` or `outline`.
- **`size` is density:** `"sm" | "default"`, plus `"lg"` where a bigger control makes sense. On overlays (Dialog, AlertDialog, Sheet, Drawer, Popover, HoverCard, Tooltip, Command) it's the spacing inside. Dialog and AlertDialog take their width from a separate `width` prop.
- **Close buttons:** `DialogClose`, `SheetClose`, `DrawerClose` and `PopoverClose` render an outline `Button` unless you pass `render`. The built-in close (X) button stays aligned with the content at either `size`. AlertDialog has no X button: use `AlertDialogCancel`.
- **`render`** swaps the element a part renders, such as `render={<Link href="/" />}`. The render element's own props win, and class names and styles merge.
- **Text for screen readers and translation** comes from `xxxLabel` props, such as `closeLabel` or `listLabel`. A label that names one item is a function, such as ``removeLabel={(name) => `Remove ${name}`}``. Placeholders use `placeholder`, as in HTML.
- **Invalid state:** inside a `Field`, controls are labelled, described and marked invalid for you, `DatePicker` included. Outside one, pass `aria-invalid`. Only `NumberField`, `DatePicker` and `FileUpload` have an `invalid` prop, because their props don't reach the element that needs it.
- **Groups:** render a `CheckboxGroup` or `RadioGroup` through `FieldSet`'s `render` prop so the `FieldLegend` names the group, and wrap each choice in `FieldItem` inside a `Field`.
- **Descriptions:** `FieldLabel`, `FieldDescription` and `FieldError` must sit inside a `Field`, or Base UI throws. To describe a `FieldSet`, a `FieldTitle` or any other section, use `FieldText`, which renders a plain paragraph and isn't linked to a control.
- **Styling hooks:** every part sets `data-slot`, and variants show up as `data-variant`, `data-size` and so on, so you can style them from CSS. Blocks copied from shadcn that select `data-sidebar` need `data-slot` instead (`data-sidebar="menu-button"` becomes `data-slot="sidebar-menu-button"`).
- **Usage warnings** appear once in the development console when a component is used in a way that won't work (an icon-only button with no name, a `min` above `max`). Production builds don't log them.

### Additions to shadcn

The components are shadcn's, unchanged: every prop, value, export and `data-slot` shadcn has works as it does there, and a component used with shadcn's props alone renders as shadcn's does. What we add is listed here. What is marked **a11y fix** applies without any prop of ours. `AlertDialogAction`'s handling of an `onClick` that returns a promise also applies without any prop of ours, but it is not an a11y fix (see its row).

| Component   | Added                                                                                                                                                      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AlertDialog | `AlertDialogContent` `spacing`: `sm`; `AlertDialogMedia` `variant`: `destructive`; `AlertDialogAction` `onClick` that returns a promise                    | `spacing="sm"` is one step under shadcn's padding in every style (and in `nova` the footer's negative margins and padding follow, so the footer still reaches the edges); the content sets `data-spacing`, and `size` stays shadcn's width. **`AlertDialogAction`:** whenever `onClick` returns a promise, with no prop of ours, the button shows `loading` until the promise settles, `AlertDialogCancel` is disabled and Escape is blocked while it runs, and the dialog closes when the promise resolves, unless you called `event.preventDefault()`. This is behaviour shadcn's `AlertDialogAction` does not have, not an a11y fix, and whether it stays automatic or moves behind a prop is not settled yet. If the promise rejects, the dialog stays open and the buttons work again; the error is not consumed, so it surfaces as an unhandled rejection exactly as from an async `onClick` on shadcn's button (catch it in `onClick` to show it). An `onClick` that returns nothing behaves as in shadcn: the dialog stays open and you close it yourself. **a11y fix:** `AlertDialogCancel` gets focus first when the dialog opens, wherever it sits in the DOM, except when the dialog is opened by touch, where the popup takes focus as in shadcn (with no Cancel the focus is shadcn's too; an `initialFocus` you pass to `AlertDialogContent` wins). **a11y fix:** `AlertDialogMedia` has `aria-hidden="true"`, as the icon is decoration; pass `aria-hidden` to change it.                                                                                                                                                                                 |
| Badge       | `variant`: `brand`, `success`, `warning`; `appearance`: `soft`, `solid`, `outline`; `size`: `sm`                                                           | `brand`, `success` and `warning` take an `appearance` (`soft` unless given); `destructive` takes one too and without it stays shadcn's. On any other variant `appearance` is ignored and logs a warning. `sm` is one step smaller than the default (shorter and narrower padding; in `sera`, smaller type). The badge sets `data-appearance` when an appearance takes effect. Like shadcn's, `badge.tsx` has no `"use client"`, so a server component can call `badgeVariants()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Button      | `variant`: `brand`, `success`, `warning`; `startIcon`, `endIcon`; `loading`, `loadingLabel` (default `"Loading"`)                                          | `brand` follows `default`, `success` and `warning` follow `destructive`, in every style, except on hover: `brand` fades less and `success` and `warning` darken their text, so the hovered text keeps 4.5:1 contrast. Icons are wrapped in `<span data-icon="inline-start">` / `<span data-icon="inline-end">`, so shadcn's icon padding applies. While loading, a spinner takes the start icon's place or sits centered, and the button keeps its size, sets `data-loading` and `aria-busy`, and can't be pressed but stays focusable. Passing `loading` (even `false`) wraps the children in `<span data-slot="button-label">` and adds an `aria-live="polite"` region next to the button. The button element is the same one when `loading` appears or goes away, and a button that starts without `loading` gets its region empty first and its text one render later, so the announcement is made. **a11y fix:** a `render` element with an `href` (such as `<a href>` or `<Link>`, also from a server component) stays a plain link instead of getting `role="button"`; `loading` and `disabled` have no effect on it and log a warning. An `<a>` without `href` is not a link and stays a button, as in shadcn. **a11y fix:** a `render` element with another tag, such as `<div />` or an `<a>` without `href`, sets `nativeButton={false}` unless you pass it. An icon-only button (`size="icon*"`) with no `aria-label`, `aria-labelledby`, `title` or text logs a warning. As in shadcn, `button.tsx` has no `"use client"`, so a server component can call `buttonVariants()`; the code that needs the client is installed next to it as `button-client.tsx`. |
| Dialog      | `DialogContent` `width`: `lg`, `xl`; `DialogContent` `spacing`: `sm`; `closeLabel` on `DialogContent` and `DialogFooter` (default `"Close"`); `DialogBody` | `width` sets the largest width from the `sm` breakpoint (`lg` is `max-w-2xl`, `xl` is `max-w-4xl`, the same in every style); `default` is shadcn's width, and an `sm:max-w-*` class you pass wins. `spacing="sm"` is one step under shadcn's padding in every style (in `nova` the footer's negative margins and padding follow; in `sera` the X button moves in with the padding). The content sets `data-width` and `data-spacing`, and the built-in X sets `data-corner-close`. `closeLabel` names the X button and is the text of the footer's close button. `DialogBody` (`data-slot="dialog-body"`) holds content that may be long: with a body the dialog stays within the screen and the body scrolls, showing a divider on the side with more to read (it sets `data-overflow-top` and `data-overflow-bottom` there), and becomes focusable while it scrolls so the keyboard can scroll it. At the top or bottom of the dialog the body reaches the edge and pads itself, keeping clear of the built-in X button (a `DialogClose` of your own is not mistaken for it); a `<form className="contents">` around body and footer is seen through. A dialog without a `DialogBody` renders as shadcn's. In development, a dialog that opens without a `DialogTitle` or `aria-label` logs a warning.                                                                                                                                                                                                                                                                                                                                                                  |
| Input       | `controlSize`: `lg`                                                                                                                                        | `lg` is as high as a `Button` of size `lg` in the same style, with a little more horizontal padding (none in `sera`, as in shadcn's input); the default is shadcn's input. The prop is not `size` because `size` is the HTML attribute (character width), which still works: `<Input size={20} />` keeps `size="20"` on the `<input>`. A height or padding class you pass wins over `lg`. Like shadcn's, `input.tsx` has no `"use client"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Label       | `disabled`; `render`                                                                                                                                       | `disabled` makes the label look like a disabled control (`cursor-not-allowed`, dimmed with `opacity-50` as shadcn dims a label beside a disabled peer); it sets no attribute, so disable the control itself too. `render` replaces the `<label>` with your element: its own props win and class names merge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Separator   | `decorative`                                                                                                                                               | With `decorative` the line has no `separator` role and no `aria-orientation`, and gets `aria-hidden="true"`, over a `role` or `aria-hidden` you pass; its element, `data-slot`, `data-orientation` and look stay shadcn's. Without it (the default, `false`) the separator is shadcn's.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Textarea    | `size`: `lg`; `autoGrow`; `render`                                                                                                                         | `lg` has a larger minimum height and a little more horizontal padding (none in `sera`, as in shadcn's textarea); a `min-h-*` or padding class you pass wins over it. `autoGrow` is on by default: the textarea grows with its text, as shadcn's does. `autoGrow={false}` sizes it by `rows` (above the minimum height) and lets the user resize it vertically. `render` replaces the `<textarea>` with your element: its own props win and class names merge. Like shadcn's, `textarea.tsx` has no `"use client"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

Under `spacing="sm"`, the footer's margins and padding in `AlertDialogContent` and `DialogContent` come from the content's own rule, so they win over margin or padding classes you pass to `AlertDialogFooter` or `DialogFooter`.

With a `DialogBody`, `DialogContent` becomes a capped flex column, and those rules win over a `max-h-*` or `grid` class you pass to `DialogContent`. The body must be a direct child of `DialogContent`, or sit inside a wrapper with `display: contents` (such as `<form className="contents">`); deeper in other markup it is not capped and spills out of the dialog. A direct child of `DialogContent` that holds the body takes the dialog's corner radius, over a radius class you pass to it.

### Renamed props

If you installed components from an earlier version of the registry, these props have new names:

| Component                                                                    | Before                                    | Now                                                   |
| ---------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------- |
| Alert, Avatar, Card, DropdownMenuItem, GanttBar, Progress, TimelineIndicator | `tone`                                    | `variant`                                             |
| Badge                                                                        | `variant` (soft, solid, outline) / `tone` | `appearance` / `variant`                              |
| DialogContent, AlertDialogContent, CommandDialog                             | `size` (width)                            | `width` (`size` is now the spacing inside)            |
| SidebarMenuSubButton                                                         | `size="md"`                               | `size="default"`                                      |
| ComboboxList                                                                 | `optionsLabel`                            | `listLabel`                                           |
| SelectValue, DatePicker                                                      | `placeholderLabel`                        | `placeholder`                                         |
| Stepper                                                                      | `completedLabel`                          | `completeLabel`                                       |
| CommandDialog                                                                | `title` / `description`                   | `titleLabel` / `descriptionLabel`                     |
| TimePicker                                                                   | `invalid`                                 | removed: wrap it in a `Field`, or pass `aria-invalid` |

## Checks

Lint (oxlint), format (oxfmt) and type check run from the repo root:

```bash
pnpm check    # oxlint + tsc + tests in every package, then oxfmt --check
pnpm format   # let oxfmt fix formatting and sort imports
```

Each package also has its own `pnpm check`. Lint rules live in `.oxlintrc.json` and formatting in `.oxfmtrc.json` at the root. oxfmt also sorts imports: packages first, then `@athene-x/ui`, then the app's `@/` imports, then relative ones. Shared dependency versions live in the `catalog:` in `pnpm-workspace.yaml`.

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

`apps/web` serves a shadcn registry at `/r/*.json`, built from `packages/ui` by `pnpm --filter @athene-x/ui registry:build` (run automatically by `pnpm build` and `pnpm dev`).

The registry is published to GitHub Pages at `https://athene-x.github.io/ui/r` by `.github/workflows/registry.yml` on every push to `main`. It's plain JSON, so it needs no server; the demo app isn't deployed. To set it up once, in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. To move it to a domain of its own, set the `REGISTRY_URL` repository variable (**Settings → Secrets and variables → Actions → Variables**).

Set `REGISTRY_URL` to the public base URL, such as `https://ui.example.com/r`, when building for deployment elsewhere. Each item links its dependencies by absolute URL, so without it every install would fetch them from `http://localhost:3000/r`. On CI (when `CI` is set) the build stops if `REGISTRY_URL` is missing; locally it warns and uses localhost.

### Installing in another project

The project needs React 19, Tailwind CSS v4, TypeScript, and a `components.json` (from `npx shadcn init`, or written by hand). Any import alias works: components are installed with the project's own aliases, such as `@/` or `~/`. Next.js isn't required.

Add the registry to the project's `components.json` once, then install by name:

```json
{
  "registries": {
    "@athene-x": "https://athene-x.github.io/ui/r/{name}.json"
  }
}
```

```bash
npx shadcn add @athene-x/button      # Button + tokens + utils
npx shadcn add @athene-x/theme-bold  # a theme
```

Without that entry, install by URL: `npx shadcn add https://athene-x.github.io/ui/r/button.json`.

Files go into folders of their own, so they don't mix with the project's other components or replace its `lib/utils.ts`:

```text
src/components/athene-x/button.tsx
src/lib/athene-x/utils.ts
src/lib/athene-x/render.ts
```

Import them from there, such as `import { Button } from "@/components/athene-x/button"`. Without a `src` folder they go to `components/athene-x` and `lib/athene-x` at the root.

The first component also installs the `tokens` item. It adds the design tokens as **defaults**: the values go inside `@layer base` under `:where(:root)` and `:where(.dark)`. A rule outside any layer always beats one inside, and inside `@layer base` a plain `:root` or `.dark` beats `:where()`, which has no specificity, so the project's own `:root` and `.dark` values win wherever they are in the file, layered or not. Override any token by setting it in your own `:root` or `.dark`. The `@theme` mappings it adds are the color names (`--color-primary: var(--primary)`, the same as shadcn's) and Athene-X's own (`--color-brand`, `--font-heading`, ...); it leaves `--font-sans`, `--font-mono` and the `--radius-*` scale to the project.

It also adds what the components rely on, so a project with only `@import "tailwindcss"` works too:

- `@import "tw-animate-css"` for the open and close animations,
- `@import "shadcn/tailwind.css"` for the `data-open` and `data-closed` variants and the accordion animation,
- the `tw-animate-css` and `shadcn` packages.

The CLI only skips an `@import` it already finds written the same way, so keep these two lines in double quotes. A project whose formatter rewrites CSS strings to single quotes (`singleQuote: true` in Prettier or oxfmt) should override it for CSS files, otherwise each `shadcn add` adds the two imports again.

Dark mode stays the project's choice. A project that already has a `@custom-variant dark` keeps it; one without gets shadcn's `@custom-variant dark (&:is(.dark *))`, so dark mode follows a `.dark` class on `<html>`. The tokens' dark values are under `.dark`: with another strategy (such as a `data-mode` attribute), set the dark values you need under your own selector.

Fonts are up to the app: set `--font-app-sans` and `--font-app-mono` (and the theme fonts in [Themes](#themes)), or the system fonts are used. For a theme to change the font, map your `--font-sans` through `--theme-font-sans`, such as `--font-sans: var(--theme-font-sans, var(--font-app-sans))`.

### Maintaining the registry

A component brings the files it needs with it: `shadcn add` also installs the items in its `registryDependencies`, such as `utils`, `render` (the `render` prop helper), `refs` (merging a component's own ref with the caller's) and `warn` (development warnings). When a component starts importing another package file, add that item to its `registryDependencies` in `packages/ui/registry.json`. `pnpm test` fails if one is missing.

`pnpm --filter @athene-x/ui registry:test` installs components and a theme into two throwaway projects and typechecks them (needs network). Both start from a bare `@import "tailwindcss"` and their own `lib/utils.ts`; one installs by URL with `@/` imports, the other by name (`@athene-x/button`) with `~/` imports, from the registry served over HTTP.

## License

[MIT](LICENSE)
