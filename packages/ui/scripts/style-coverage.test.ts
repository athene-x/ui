import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import {
  buildStyleMap,
  findUnruledNames,
  loadStyleMap,
  STYLES,
  type StyleName,
} from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

/** [relative path, source] of every .tsx file in a package directory. */
async function readDir(
  dir: string,
  { recursive = false } = {}
): Promise<[string, string][]> {
  const names = (
    await readdir(path.join(packageDir, dir), { recursive })
  ).filter((n) => n.endsWith(".tsx"))
  return Promise.all(
    names.map(
      async (n) =>
        [
          `${dir}/${n}`,
          await readFile(path.join(packageDir, dir, n), "utf8"),
        ] as [string, string]
    )
  )
}

async function sources(): Promise<[string, string][]> {
  return [
    ...(await readDir("src/components")),
    ...(await readDir("src/internal")),
  ]
}

async function loadCoverageInput() {
  const entries = await Promise.all(
    STYLES.map(async (s) => [s, await loadStyleMap(s)] as const)
  )
  return {
    sources: (await sources()).map(([, source]) => source),
    upstreamSources: (await readDir("upstream/base/ui")).map(
      ([, source]) => source
    ),
    maps: Object.fromEntries(entries) as Record<
      StyleName,
      Record<string, string>
    >,
  }
}

test("every cn- name we add has a rule in every style", async () => {
  // Names that appear in the vendored upstream sources may be empty on
  // purpose (upstream leaves about 60 of them without a rule).
  assert.deepEqual(findUnruledNames(await loadCoverageInput()), [])
})

test("every IconPlaceholder names an icon for all five libraries", async () => {
  for (const [file, source] of await sources()) {
    for (const tag of source.match(/<IconPlaceholder\b[^>]*>/g) ?? []) {
      for (const lib of [
        "lucide",
        "tabler",
        "hugeicons",
        "phosphor",
        "remixicon",
      ]) {
        assert.match(tag, new RegExp(`\\b${lib}=`), `${file}: ${tag}`)
      }
    }
  }
})

const ICON_LIBRARIES = [
  "lucide",
  "tabler",
  "hugeicons",
  "phosphor",
  "remixicon",
] as const

/** The five library names of every <IconPlaceholder> tag, one key per tag. */
function iconSets(source: string): string[] {
  return [...source.matchAll(/<IconPlaceholder\b[\s\S]*?\/?>/g)].map(([tag]) =>
    ICON_LIBRARIES.map(
      (lib) => new RegExp(`\\b${lib}="([^"]*)"`).exec(tag)?.[1] ?? ""
    ).join(" ")
  )
}

test("every IconPlaceholder uses a set of names that upstream uses", async () => {
  const upstream = new Set(
    (await readDir("upstream/base", { recursive: true })).flatMap(
      ([, source]) => iconSets(source)
    )
  )
  assert.ok(upstream.size > 0, "the scan found upstream's icons")
  const unknown = (await readDir("src/components")).flatMap(([file, source]) =>
    iconSets(source)
      .filter((set) => !upstream.has(set))
      .map((set) => `${file}: ${set}`)
  )
  assert.deepEqual(unknown, [])
})

test("every rule that replaces an upstream name says why", async () => {
  const silent: string[] = []
  for (const style of STYLES) {
    const ours = await readFile(
      path.join(packageDir, `src/styles/athene/style-${style}.css`),
      "utf8"
    ).catch(() => "")
    const upstream = buildStyleMap(
      await readFile(
        path.join(packageDir, `upstream/styles/style-${style}.css`),
        "utf8"
      )
    )
    const lines = ours.split("\n")
    lines.forEach((line, index) => {
      const name = /^\s*\.(cn-[a-z0-9-]+)\s*\{/.exec(line)?.[1]
      if (name === undefined || !(name in upstream)) return
      const above = lines[index - 1] ?? ""
      // A section marker names the component; it does not say why.
      if (!/\*\/\s*$/.test(above) || /MARK:/.test(above)) {
        silent.push(`style-${style}.css:${index + 1}: .${name}`)
      }
    })
  }
  assert.deepEqual(
    silent,
    [],
    "a rule that replaces an upstream name needs a /* why */ comment on the line above"
  )
})
