import assert from "node:assert/strict"
import fs from "node:fs"
import { syncBuiltinESMExports } from "node:module"
import path from "node:path"
import { test } from "node:test"

import { rtlFiles, rtlLeftovers } from "./rtl.ts"

/** The leftovers of a file of ours, which upstream has no version of. */
const ours = (source: string) => rtlLeftovers("ui", "ours.tsx", source, "nova")

test("reports a physical class in any kind of string", async () => {
  assert.deepEqual(await ours('export const a = "pl-2"'), ["ps-2"])
  assert.deepEqual(await ours("export const a = 'pl-2'"), ["ps-2"])
  assert.deepEqual(await ours("export const a = `pl-2 ${x} mr-1`"), [
    "ps-2",
    "me-1",
  ])
})

test("reports the classes of a template literal written on two lines", async () => {
  assert.deepEqual(await ours("export const a = `pl-2\nmr-1`"), [
    "ps-2",
    "me-1",
  ])
})

test("reads the strings inside a template literal's holes", async () => {
  assert.deepEqual(
    await ours("export const a = `flex ${open ? \"pl-2\" : 'mr-1'}`"),
    ["ps-2", "me-1"]
  )
})

test("is not thrown off by a quote in a comment or in JSX text", async () => {
  const source = [
    "// don't ` \"",
    "export const a = <p>Don't {'pl-2'} stop</p>",
    "/* ` */",
    'export const b = "mr-1"',
  ].join("\n")
  assert.deepEqual(await ours(source), ["ps-2", "me-1"])
})

test("reports only the converted class of a string that holds quotes", async () => {
  assert.deepEqual(
    await ours(`export const a = 'flex [&_[data-slot="x"]]:pl-2'`),
    ['[&_[data-slot="x"]]:ps-2']
  )
})

test("reports a class in a JSX attribute of another name", async () => {
  assert.deepEqual(await ours('export const a = <X inputClassName="pl-2" />'), [
    "ps-2",
  ])
})

// The CLI's transform drops a slash that no opacity follows.
test("passes a piece of a path that ends in a slash", async () => {
  assert.deepEqual(await ours("export const a = `@athene-x/ui/${kind}/`"), [])
})

test("passes logical classes", async () => {
  assert.deepEqual(await ours('export const a = "ms-2 text-start"'), [])
})

test("fails on a file it cannot parse", async () => {
  await assert.rejects(ours("export const a = ("), /ours\.tsx/)
})

// Upstream's own files leave nothing physical today, so a stand-in for
// use-mobile.ts shows which file is read as the base.
test("allows what upstream's file of the same kind leaves physical", async (t) => {
  const base = path.resolve(
    import.meta.dirname,
    "../upstream/base/hooks/use-mobile.ts"
  )
  const readFile = fs.promises.readFile
  t.mock.method(
    fs.promises,
    "readFile",
    async (file: string, encoding: BufferEncoding) =>
      file === base ? 'export const a = "pl-2"' : readFile(file, encoding)
  )
  syncBuiltinESMExports()
  t.after(() => {
    t.mock.restoreAll()
    syncBuiltinESMExports()
  })

  const installed = 'export const a = "pl-2"\nexport const b = "mr-1"'
  assert.deepEqual(
    await rtlLeftovers("hooks", "use-mobile.ts", installed, "nova"),
    ["me-1"]
  )
  assert.deepEqual(
    await rtlLeftovers("lib", "use-mobile.ts", installed, "nova"),
    ["ps-2", "me-1"]
  )
})

const item = (paths: string[]) => ({
  name: "x",
  type: "registry:ui",
  files: paths.map((file) => ({ path: file, type: "", content: file })),
})

test("takes an item's files under components, hooks and lib", () => {
  assert.deepEqual(
    rtlFiles(
      item([
        "src/components/a.tsx",
        "src/lib/b.ts",
        "src/hooks/c.ts",
        "src/examples/d.tsx",
      ])
    ),
    [
      { kind: "ui", file: "a.tsx", content: "src/components/a.tsx" },
      { kind: "lib", file: "b.ts", content: "src/lib/b.ts" },
      { kind: "hooks", file: "c.ts", content: "src/hooks/c.ts" },
    ]
  )
})

test("fails on a file built without its content", () => {
  assert.throws(
    () =>
      rtlFiles({
        name: "x",
        type: "registry:ui",
        files: [{ path: "src/lib/b.ts", type: "registry:lib" }],
      }),
    /src\/lib\/b\.ts/
  )
})
