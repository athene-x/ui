import { createHash } from "node:crypto"
import path from "node:path"

import type { Plugin, ViteDevServer } from "vite"

import { loadStyleMap, styleSource, type StyleName } from "./style.ts"

const src = `${path.resolve(import.meta.dirname, "../src")}${path.sep}`
const packageRoot = path.resolve(import.meta.dirname, "..")
// The two sheets every rendered page loads: Storybook's, and the browser
// tests' and smoke suite's (src/internal/test.tsx imports it).
const pageSheets = [
  path.resolve(import.meta.dirname, "../.storybook/preview.css"),
  path.resolve(import.meta.dirname, "../src/internal/test.css"),
]

// A CSS file that holds this comment gets it replaced by
// `@source inline("...")` listing every class of the style. Tailwind does not
// extract candidates from .css files, so `@source` on the style sheets does
// not reach the classes inside their @apply lists.
export const STYLE_CLASSES_MARKER = "/* athene-style: classes */"

/**
 * Throws when Storybook's preview.css or the tests' test.css lacks the
 * marker: without the `@source inline(...)` it stands for, Tailwind
 * generates only the style classes that some scanned file happens to spell
 * out, and most stories and tests render half-styled without failing.
 */
export function checkPreviewCss(file: string, code: string): void {
  if (pageSheets.includes(file) && !code.includes(STYLE_CLASSES_MARKER)) {
    throw new Error(
      `${file} must contain ${STYLE_CLASSES_MARKER}, which atheneStyle replaces with the style's classes`
    )
  }
}

function styleClasses(styleMap: Record<string, string>): string {
  const classes = new Set(
    Object.values(styleMap).flatMap((value) => value.split(/\s+/))
  )
  classes.delete("")
  return [...classes].join(" ")
}

// Resolves the cn-* names in src/**/*.tsx to one style's classes, the same
// transform the registry build applies, so dev output matches what clients
// install. Each instance owns its cache: the 8 Vitest projects each get their
// own style.
export function atheneStyle(options: {
  style: StyleName
  /** For tests only; the default is loadStyleMap. */
  loadMap?: (style: StyleName) => Promise<Record<string, string>>
}): Plugin {
  const loadMap = options.loadMap ?? loadStyleMap
  const cache = new Map<string, string>()
  let styleMap: Promise<Record<string, string>> | undefined
  const getStyleMap = () => (styleMap ??= loadMap(options.style))
  // The two sheets that make up this style. The second may not exist yet.
  const sheets = [
    path.join(packageRoot, "upstream/styles", `style-${options.style}.css`),
    path.join(packageRoot, "src/styles/athene", `style-${options.style}.css`),
  ]
  let server: ViteDevServer | undefined
  // Bumped when a sheet changes, so a transform that already holds the old map
  // does not put its result into the freshly cleared cache.
  let generation = 0

  return {
    name: "athene-style",
    enforce: "pre",
    // Story code reads the style (a11y exceptions are scoped per style).
    config: () => ({
      define: { __ATHENE_STYLE__: JSON.stringify(options.style) },
    }),
    configureServer(devServer) {
      server = devServer
    },
    buildStart() {
      for (const sheet of sheets) this.addWatchFile(sheet)
    },
    watchChange(id) {
      if (!sheets.includes(id)) return
      generation++
      styleMap = undefined
      cache.clear()
      // Vite serves a module's last transform result before any plugin runs,
      // and no module imports the sheets, so none is invalidated for us.
      server?.moduleGraph.invalidateAll()
      // The classes are baked into preview.css and every transformed module,
      // so a partial HMR update would leave stale styles behind.
      server?.ws.send({ type: "full-reload" })
    },
    async transform(code, id) {
      const file = id.split("?", 1)[0] ?? id
      checkPreviewCss(file, code)
      if (file.endsWith(".css") && code.includes(STYLE_CLASSES_MARKER)) {
        const list = styleClasses(await getStyleMap())
        return {
          code: code.replace(
            STYLE_CLASSES_MARKER,
            `@source inline("${list}");`
          ),
          map: null,
        }
      }
      if (!file.startsWith(src) || !file.endsWith(".tsx")) {
        return null
      }
      const key = createHash("sha256").update(code).digest("hex")
      let result = cache.get(key)
      if (result === undefined) {
        const started = generation
        result = await styleSource(code, await getStyleMap())
        if (started === generation) cache.set(key, result)
      }
      return { code: result, map: null }
    },
  }
}
