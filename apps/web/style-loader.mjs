// Resolves packages/ui's cn-* style names at build time, the way an install
// does: the same transformStyle and style map that Storybook's atheneStyle
// plugin uses (packages/ui/scripts/vite-style-plugin.ts). On a .css file it
// replaces the marker with `@source inline(...)` listing the style's classes,
// since Tailwind reads no classes from the style sheets' @apply lists.
import { loadStyleMap, styleSource } from "../../packages/ui/scripts/style.ts"
import { STYLE_CLASSES_MARKER } from "../../packages/ui/scripts/vite-style-plugin.ts"

const maps = new Map()

function styleMap(style) {
  let map = maps.get(style)
  if (!map) {
    map = loadStyleMap(style)
    maps.set(style, map)
  }
  return map
}

function styleClasses(map) {
  const classes = new Set(
    Object.values(map).flatMap((value) => value.split(/\s+/))
  )
  classes.delete("")
  return [...classes].join(" ")
}

// A webpack loader receives its context (options, async callback) as `this`.
export default function styleLoader(source) {
  // oxlint-disable-next-line no-this-in-exported-function
  const loader = this
  const callback = loader.async()
  const { style } = loader.getOptions()
  styleMap(style)
    .then(async (map) => {
      if (loader.resourcePath.endsWith(".css")) {
        if (!source.includes(STYLE_CLASSES_MARKER)) return source
        return source.replace(
          STYLE_CLASSES_MARKER,
          `@source inline("${styleClasses(map)}");`
        )
      }
      return styleSource(source, map)
    })
    .then((result) => callback(null, result), callback)
}
