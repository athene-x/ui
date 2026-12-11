import { createHash } from "node:crypto"
import path from "node:path"

import type { Plugin } from "vite"

import { loadStyleMap, styleSource, type StyleName } from "./style.ts"

const src = `${path.resolve(import.meta.dirname, "../src")}${path.sep}`
const previewCss = path.resolve(
  import.meta.dirname,
  "../.storybook/preview.css"
)

// A CSS file that holds this comment gets it replaced by
// `@source inline("...")` listing every class of the style. Tailwind does not
// extract candidates from .css files, so `@source` on the style sheets does
// not reach the classes inside their @apply lists.
export const STYLE_CLASSES_MARKER = "/* athene-style: classes */"

/**
 * Throws when Storybook's preview.css lacks the marker: without the
 * `@source inline(...)` it stands for, Tailwind generates only the style
 * classes that some scanned file happens to spell out, and most stories
 * render half-styled without failing.
 */
export function checkPreviewCss(file: string, code: string): void {
  if (file === previewCss && !code.includes(STYLE_CLASSES_MARKER)) {
    throw new Error(
      `${previewCss} must contain ${STYLE_CLASSES_MARKER}, which atheneStyle replaces with the style's classes`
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
export function atheneStyle(options: { style: StyleName }): Plugin {
  const cache = new Map<string, string>()
  let styleMap: Promise<Record<string, string>> | undefined
  const getStyleMap = () => (styleMap ??= loadStyleMap(options.style))

  return {
    name: "athene-style",
    enforce: "pre",
    // Story code reads the style (a11y exceptions are scoped per style).
    config: () => ({
      define: { __ATHENE_STYLE__: JSON.stringify(options.style) },
    }),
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
        result = await styleSource(code, await getStyleMap())
        cache.set(key, result)
      }
      return { code: result, map: null }
    },
  }
}
