# Demo app

A Next.js app that uses the components from `packages/ui` straight from source.

## Style

The components carry shadcn's `cn-*` style names. As with an install, they are resolved at build time to one of shadcn's styles. `style-loader.mjs` runs packages/ui's own transform (the one its browser tests use) over `packages/ui/src` and adds that style's classes to Tailwind. The `STYLE` environment variable picks the style for a dev server or a build:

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

Unlike an install, the names the shadcn CLI resolves itself (`cn-font-heading`, `cn-rtl-flip`, `cn-menu-target`, `cn-menu-translucent`, `cn-logical-sides`) stay unresolved, as in the tests.

Light and dark mode switch at runtime from the header.

## Component gallery

`/components` lists every component that has examples, and `/components/<name>` shows each of its examples: ours (`packages/ui/src/components/<name>.examples.tsx`) and shadcn's (`packages/ui/src/examples/<name>-example.tsx`). Each example renders in its own frame from `/examples/<name>/<example>`, so a dialog or menu that opens on load stays inside it. `src/features/gallery/catalog.tsx` imports every examples file and `names.ts` lists the names and example ids; `packages/ui/scripts/gallery.test.ts` fails when either misses a file or an export.

## Server components

`/server-components` (linked from `/components`) is a server component, as is every file it imports from `src/features/server-components`: none has a directive. It renders every value export of every component file in `packages/ui/src/components` that has no `"use client"` (the gallery cannot show this, as its catalog is a client component), so a component that needs the client without saying so fails here, in `next build` or on the first request, rather than in a project. `packages/ui/scripts/server-components.test.ts` fails when an export is missing or a page file gains a directive.

Its last section passes a `render` element made in the server component to the client parts that read it (`Label`, `FieldContent`, `FieldSet`, `InputGroup`, `InputGroupAddon`, `Direction`; the layout passes one to `SidebarInset`). That section is an async component: in `next dev`, elements a server component returns after awaiting reach a client component as lazy references, which `resolveRender` in `packages/ui/src/lib/render.ts` reads as the element. `check:hydration --dev` catches a part that does not.

## Hydration check

`scripts/check-hydration.ts` opens every page in Chromium and fails on a hydration mismatch, a console error, an uncaught error or a same-origin request that fails (a status of 400 or more, or no response at all), in the page or in any frame it holds (the gallery's examples are frames). It serves the build in `.next`, so build first, with the style you want and in UTC with the en-US locale:

```sh
TZ=UTC LC_ALL=en_US.UTF-8 STYLE=lyra pnpm --filter web build
pnpm --filter web check:hydration                       # every route, next start
pnpm --filter web check:hydration --only /components/date-picker
pnpm --filter web check:hydration --dev                 # the app's pages, next dev
```

It starts the server itself (`next start -p 3210`, or `next dev -p 3211` with `--dev`) and stops it at the end; it refuses to run when something already answers on that port. The routes are the app's pages (`APP_ROUTES`), `/components/<name>` for every gallery entry and `/examples/<name>/<example>` for every example, from `src/features/gallery/names.ts`. Each page loads, waits for the network to go quiet and an idle moment, then runs its `STEPS` entry, if any, to check a state behind a click. Up to four pages load at once. A problem prints as `<route>: <kind>: <message>`, where `kind` is `hydration`, `console`, `pageerror`, `http <status>`, `requestfailed`, `render-zone` or `check` (the page did not load or its step threw), and the run ends with `checked <n> routes (<mode>)`. A problem in a frame starts its message with `in <frame path>: `, so on `/components/<name>` it names the example it came from.

The server runs in UTC with the en-US locale and the browser in Asia/Bangkok with th-TH, so text formatted with the machine's defaults (a date, a month name, a number) differs between the server's HTML and the browser's first render. The root layout writes the zone and locale a page was rendered in to `<meta name="render-zone">`. Pages prerendered at build time carry the build's, which is why the build runs with `TZ` and `LC_ALL`: a page not rendered in `UTC en-US`, or a browser that does not differ from it, fails the run.

Production React reports a mismatched text (error #418) but neither reports nor fixes a mismatched attribute. `--dev` runs `next dev`, whose React reports both, on the app's pages only (the gallery's hundreds of routes would each compile on first visit). `--only <prefix>` checks only the routes that start with it, and says the run is partial.

`KNOWN` lists the problems that are not ours to fix. Each row matches the whole printed line and gives its reason. A matched problem is listed but does not fail the run. In a full run (`next start` without `--only`), a row that matches nothing fails it, so the list cannot go stale. A row is only for shadcn's own examples, which are vendored and not edited (`packages/ui/src/examples/**`): it names the example's route, or the example's frame on the `/components/<name>` page (so the same problem in an example of ours on that page still fails), and the upstream line that causes the problem. Anything else is a bug to fix.
