# Demo app

A Next.js app that uses the components from `packages/ui` straight from source.

## Style

The components carry shadcn's `cn-*` style names. As with an install, they are resolved at build time to one of shadcn's styles. `style-loader.mjs` runs packages/ui's own transform (the one Storybook uses) over `packages/ui/src` and adds that style's classes to Tailwind. The `STYLE` environment variable picks the style for a dev server or a build:

```sh
pnpm --filter web dev                # nova, the default
STYLE=lyra pnpm --filter web dev
STYLE=maia pnpm --filter web build
```

Valid names: `vega`, `nova`, `maia`, `lyra`, `mira`, `luma`, `sera`, `rhea`. An unknown name stops the app at startup with the list of valid names. Light and dark mode switch at runtime from the header.
