# Demo app

A Next.js app that uses the components from `packages/ui` straight from source.

## Style

The components carry shadcn's `cn-*` style names. As with an install, they are resolved at build time to one of shadcn's styles. `style-loader.mjs` runs packages/ui's own transform (the one Storybook uses) over `packages/ui/src` and adds that style's classes to Tailwind. The `STYLE` environment variable picks the style for a dev server or a build:

```sh
pnpm --filter web dev                # nova, the default
STYLE=lyra pnpm --filter web dev
STYLE=maia pnpm --filter web build
```

Valid names: `vega`, `nova`, `maia`, `lyra`, `mira`, `luma`, `sera`, `rhea`. An unknown name stops the app at startup with the list of valid names. An edit to a style sheet (`packages/ui/upstream/styles/style-<name>.css` or `packages/ui/src/styles/athene/style-<name>.css`) reaches a running dev server.

Turbopack keeps transforms in a cache on disk that survives restarts and does not notice a change to the loader itself. After changing `style-loader.mjs` or `packages/ui/scripts/style.ts` (or upgrading `shadcn`), delete both caches once:

```sh
rm -rf apps/web/.next/dev/cache apps/web/.next/cache/turbopack
```

Unlike an install, the names the shadcn CLI resolves itself (`cn-font-heading`, `cn-rtl-flip`, `cn-menu-target`, `cn-menu-translucent`, `cn-logical-sides`) stay unresolved, as in Storybook and the tests.

Light and dark mode switch at runtime from the header.

## Component gallery

`/components` lists every component that has examples, and `/components/<name>` shows each of its examples: ours (`packages/ui/src/components/<name>.examples.tsx`) and shadcn's (`packages/ui/src/examples/<name>-example.tsx`). Each example renders in its own frame from `/examples/<name>/<example>`, so a dialog or menu that opens on load stays inside it. `src/features/gallery/catalog.tsx` imports every examples file and `names.ts` lists the names and example ids; `packages/ui/scripts/gallery.test.ts` fails when either misses a file or an export.
