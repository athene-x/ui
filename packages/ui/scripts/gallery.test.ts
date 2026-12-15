// Keeps the demo app's component gallery (apps/web/src/features/gallery)
// complete: its catalog imports every examples file of ours and every
// upstream example, and the server-safe list of names and example ids that
// its routes are built from agrees with the catalog.
import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { exampleExports, exampleName } from "./examples.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const galleryDir = path.resolve(
  packageDir,
  "../../apps/web/src/features/gallery"
)
const catalogFile = path.join(galleryDir, "catalog.tsx")
const namesFile = path.join(galleryDir, "names.ts")

/** The base names of the files a glob relative to src matches, sorted. */
async function files(pattern: string): Promise<string[]> {
  const found: string[] = []
  for await (const file of glob(pattern, {
    cwd: path.join(packageDir, "src"),
  })) {
    found.push(path.basename(file))
  }
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return found.sort()
}

function sorted(values: readonly string[]): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return [...values].sort()
}

/** The module specifiers a source imports from `prefix`, sorted. */
function importsFrom(source: string, prefix: string): string[] {
  return sorted(
    [...source.matchAll(/^import .* from "([^"]+)"$/gm)]
      .map((match) => match[1]!)
      .filter((specifier) => specifier.startsWith(prefix))
      .map((specifier) => specifier.slice(prefix.length))
  )
}

/** The catalog's entries: key, the namespace of ours, the upstream names. */
function catalogEntries(source: string) {
  return [
    ...source.matchAll(
      /^ {2}"?([a-z0-9-]+)"?: \{ ours: (\w+|\{\}), upstream: \[([\w, ]*)\] \},?$/gm
    ),
  ].map((match) => ({
    key: match[1]!,
    ours: match[2]!,
    upstream: match[3]!
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
  }))
}

/** The identifier each `import … from "<specifier>"` binds, by specifier. */
function bindings(source: string): Map<string, string> {
  return new Map(
    [...source.matchAll(/^import (?:\* as )?(\w+) from "([^"]+)"$/gm)].map(
      (match) => [match[2]!, match[1]!]
    )
  )
}

/**
 * The component an upstream example belongs to: the longest leading part of
 * its name that is a component file. `sidebar-floating-example` belongs to
 * sidebar (there is no sidebar-floating.tsx); `button-group-example` to
 * button-group, not button.
 */
function ownerOf(specifier: string, components: ReadonlySet<string>): string {
  const parts = specifier
    .slice(specifier.lastIndexOf("/") + 1)
    .replace(/-example$/, "")
    .split("-")
  for (let end = parts.length; end > 0; end--) {
    const name = parts.slice(0, end).join("-")
    if (components.has(name)) return name
  }
  throw new Error(`${specifier} belongs to no component file`)
}

test("the gallery imports every examples file and every upstream example", async () => {
  const source = await readFile(catalogFile, "utf8")
  assert.deepEqual(
    importsFrom(source, "@athene-x/ui/components/").map(
      (specifier) => `${specifier}.tsx`
    ),
    await files("components/*.examples.tsx")
  )
  assert.deepEqual(
    importsFrom(source, "@athene-x/ui/examples/").map(
      (specifier) => `${specifier}.tsx`
    ),
    await files("examples/*-example.tsx")
  )

  // Every import is used by exactly one catalog entry.
  const bound = bindings(source)
  const used = catalogEntries(source).flatMap((entry) => [
    ...(entry.ours === "{}" ? [] : [entry.ours]),
    ...entry.upstream,
  ])
  const imported = [...bound]
    .filter(([specifier]) => specifier.startsWith("@athene-x/ui/"))
    .map(([, name]) => name)
  assert.deepEqual(sorted(used), sorted(imported))
})

test("galleryNames equals the catalog keys", async () => {
  const { galleryNames } = await import(namesFile)
  const keys = catalogEntries(await readFile(catalogFile, "utf8")).map(
    (entry) => entry.key
  )
  assert.ok(keys.length > 0, "the catalog has no entries")
  assert.deepEqual(galleryNames, keys)
})

test("galleryExamples lists every example of each entry in catalog order", async () => {
  const { galleryExamples } = await import(namesFile)
  const source = await readFile(catalogFile, "utf8")
  const bound = bindings(source)
  const fileOf = new Map(
    [...bound].map(([specifier, name]) => [name, specifier])
  )

  const components = new Set(
    (await files("components/*.tsx"))
      .filter((file) => /^[a-z0-9-]+\.tsx$/.test(file))
      .map((file) => file.slice(0, -".tsx".length))
  )
  for (const entry of catalogEntries(source)) {
    const expectedOurs =
      entry.ours === "{}"
        ? []
        : exampleExports(
            await readFile(
              path.join(
                packageDir,
                "src/components",
                `${fileOf.get(entry.ours)!.split("/").pop()}.tsx`
              ),
              "utf8"
            )
          )
    const expectedUpstream = entry.upstream.map(
      (name) => `${exampleName(`${fileOf.get(name)!}.tsx`)}Example`
    )
    // Each entry holds its own component's files: ours is
    // `<key>.examples`, and an upstream example is `<key>-example` or a
    // variant of it (`sidebar-floating-example` under "sidebar").
    if (entry.ours !== "{}") {
      assert.equal(
        fileOf.get(entry.ours),
        `@athene-x/ui/components/${entry.key}.examples`,
        entry.key
      )
    }
    for (const name of entry.upstream) {
      assert.equal(
        ownerOf(fileOf.get(name)!, components),
        entry.key,
        `${name} belongs under another entry`
      )
    }
    // The upstream binding is named after its id, so a reader of the
    // catalog sees the same name as the route.
    assert.deepEqual(entry.upstream, expectedUpstream, entry.key)
    assert.deepEqual(
      galleryExamples[entry.key],
      { ours: expectedOurs, upstream: expectedUpstream },
      entry.key
    )
    const ids = [...expectedOurs, ...expectedUpstream]
    assert.equal(new Set(ids).size, ids.length, `${entry.key}: ids repeat`)
  }
})
