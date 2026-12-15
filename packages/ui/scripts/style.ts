import { readFile } from "node:fs/promises"
import path from "node:path"

import { createStyleMap, transformStyle } from "shadcn/utils"

import { STYLES, type StyleName } from "./styles.ts"

export { STYLES, type StyleName }

const packageDir = path.resolve(import.meta.dirname, "..")

// Names the shadcn CLI resolves at install time; transformStyle leaves them.
export const CLI_NAMES: ReadonlySet<string> = new Set([
  "cn-menu-target",
  "cn-menu-translucent",
  "cn-logical-sides",
  "cn-rtl-flip",
  "cn-font-heading",
])

// A CSS file that holds this comment gets it replaced by
// `@source inline("...")` listing every class of the style (atheneStyle in
// vite-style-plugin.ts, and the demo app's style-loader.mjs). Tailwind does
// not extract candidates from .css files, so `@source` on the style sheets
// does not reach the classes inside their @apply lists.
export const STYLE_CLASSES_MARKER = "/* athene-style: classes */"

/**
 * The two sheets a style's map is built from: upstream's, then ours (which
 * may not exist yet). Watchers use it to rebuild the map on an edit.
 */
export function styleSheets(style: StyleName): [string, string] {
  return [
    path.join(packageDir, `upstream/styles/style-${style}.css`),
    path.join(packageDir, `src/styles/athene/style-${style}.css`),
  ]
}

// Each sheet gets its own map. Concatenating the CSS would mix the classes of
// two rules with the same name instead of letting ours replace upstream's.
export function buildStyleMap(
  upstreamCss: string,
  oursCss?: string
): Record<string, string> {
  return {
    ...createStyleMap(upstreamCss),
    ...(oursCss === undefined ? {} : createStyleMap(oursCss)),
  }
}

async function readIfExists(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8")
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return undefined
    }
    throw error
  }
}

function readUpstreamSheet(style: StyleName): Promise<string> {
  return readFile(styleSheets(style)[0], "utf8")
}

/** Upstream's rules alone, before ours replace or add any. */
export async function loadUpstreamStyleMap(
  style: StyleName
): Promise<Record<string, string>> {
  return buildStyleMap(await readUpstreamSheet(style))
}

export async function loadStyleMap(
  style: StyleName
): Promise<Record<string, string>> {
  const upstream = await readUpstreamSheet(style)
  const ours = await readIfExists(styleSheets(style)[1])
  return buildStyleMap(upstream, ours)
}

export function styleSource(
  source: string,
  styleMap: Record<string, string>
): Promise<string> {
  return transformStyle(source, { styleMap })
}

function namesIn(sources: string[]): Set<string> {
  const names = new Set<string>()
  for (const source of sources) {
    for (const match of source.matchAll(
      /(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*/g
    )) {
      names.add(match[0])
    }
  }
  return names
}

export function findUnruledNames(input: {
  sources: string[]
  upstreamSources: string[]
  maps: Record<StyleName, Record<string, string>>
}): { style: StyleName; name: string }[] {
  const upstream = namesIn(input.upstreamSources)
  const ours = [...namesIn(input.sources)].filter(
    (name) => !upstream.has(name) && !CLI_NAMES.has(name)
  )
  // A rule must give the name classes: a key with an empty rule styles
  // nothing.
  return STYLES.flatMap((style) =>
    ours
      .filter((name) => !input.maps[style][name]?.trim())
      .map((name) => ({ style, name }))
  )
}
