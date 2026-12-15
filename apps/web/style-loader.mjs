// Resolves packages/ui's cn-* style names at build time, the way an install
// does: the same transformStyle and style map that Storybook's atheneStyle
// plugin uses (packages/ui/scripts/vite-style-plugin.ts). On a .css file it
// replaces the marker with `@source inline(...)` listing the style's classes,
// since Tailwind reads no classes from the style sheets' @apply lists.
import {
  buildStyleMap,
  STYLE_CLASSES_MARKER,
  styleSheets,
  styleSource,
} from "@athene-x/ui/scripts/style"

// Maps by the sheets' text, so an edited sheet builds a new one.
const maps = new Map()

/**
 * Reads a sheet through the loader's file system, not node:fs: Turbopack
 * tracks the files a loader reads this way (as it tracks addDependency
 * below) and transforms again when one changes. A missing sheet is
 * undefined.
 */
function readSheet(loader, file) {
  return new Promise((resolve, reject) => {
    loader.fs.readFile(file, (error, data) => {
      if (error) {
        if (error.code === "ENOENT") resolve(undefined)
        else reject(error)
      } else resolve(String(data))
    })
  })
}

async function styleMap(loader, style) {
  const [upstreamSheet, ourSheet] = styleSheets(style)
  const upstream = await readSheet(loader, upstreamSheet)
  if (upstream === undefined) throw new Error(`${upstreamSheet} is missing`)
  const ours = await readSheet(loader, ourSheet)
  const key = `${style}\0${upstream}\0${ours ?? ""}`
  let map = maps.get(key)
  if (!map) {
    map = buildStyleMap(upstream, ours)
    maps.clear()
    maps.set(key, map)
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
  // Every result depends on the sheets: webpack learns it from these, and
  // Turbopack from the reads in styleMap.
  for (const sheet of styleSheets(style)) loader.addDependency(sheet)
  styleMap(loader, style)
    .then(async (map) => {
      if (loader.resourcePath.endsWith(".css")) {
        // Without the marker Tailwind generates only the style classes some
        // scanned file spells out, and the demo renders half-styled.
        if (!source.includes(STYLE_CLASSES_MARKER)) {
          throw new Error(
            `${loader.resourcePath} must contain ${STYLE_CLASSES_MARKER}, which style-loader.mjs replaces with the style's classes`
          )
        }
        return source.replace(
          STYLE_CLASSES_MARKER,
          `@source inline("${styleClasses(map)}");`
        )
      }
      return styleSource(source, map)
    })
    .then((result) => callback(null, result), callback)
}
