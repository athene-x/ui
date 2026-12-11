import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import {
  findUnruledNames,
  loadStyleMap,
  STYLES,
  type StyleName,
} from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

/** [relative path, source] of every .tsx file in a package directory. */
async function readDir(dir: string): Promise<[string, string][]> {
  const names = (await readdir(path.join(packageDir, dir))).filter((n) =>
    n.endsWith(".tsx")
  )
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
