import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import {
  atheneStyle,
  checkPageCss,
  STYLE_CLASSES_MARKER,
} from "./vite-style-plugin.ts"

test("checkPageCss throws when test.css lost the marker", () => {
  const testCss = path.resolve(import.meta.dirname, "../src/internal/test.css")
  assert.throws(
    () => checkPageCss(testCss, '@import "../styles/globals.css";'),
    /must contain/
  )
  assert.doesNotThrow(() =>
    checkPageCss(testCss, `@import "x.css";\n${STYLE_CLASSES_MARKER}\n`)
  )
})

test("checkPageCss ignores every other file", () => {
  assert.doesNotThrow(() =>
    checkPageCss(
      path.resolve(import.meta.dirname, "../src/styles/globals.css"),
      ""
    )
  )
})

test("a changed style sheet reloads the style map", async () => {
  let loads = 0
  const plugin = atheneStyle({
    style: "nova",
    loadMap: async () => ({ "cn-x": loads++ === 0 ? "a" : "b" }),
  })
  const file = path.resolve(import.meta.dirname, "../src/button.tsx")
  const source = 'export const x = <i className="cn-x" />'
  const run = async () => {
    const transform = plugin.transform as (
      code: string,
      id: string
    ) => Promise<{ code: string } | null>
    return (await transform.call({}, source, file))?.code
  }
  const watchChange = plugin.watchChange as (id: string) => void

  assert.match((await run()) ?? "", /"a"/)

  const other = path.resolve(
    import.meta.dirname,
    "../src/styles/athene/style-vega.css"
  )
  watchChange.call({}, other)
  assert.match((await run()) ?? "", /"a"/)
  assert.equal(loads, 1)

  watchChange.call(
    {},
    path.resolve(import.meta.dirname, "../src/styles/athene/style-nova.css")
  )
  assert.match((await run()) ?? "", /"b"/)

  watchChange.call(
    {},
    path.resolve(import.meta.dirname, "../upstream/styles/style-nova.css")
  )
  assert.equal(loads, 2)
  assert.match((await run()) ?? "", /"b"/)
  assert.equal(loads, 3)
})

function fakeServer() {
  const sent: unknown[] = []
  return {
    sent,
    server: {
      moduleGraph: { invalidateAll: () => sent.push("invalidateAll") },
      ws: { send: (message: unknown) => sent.push(message) },
    },
  }
}

const sheet = (relative: string) =>
  path.resolve(import.meta.dirname, "..", relative)

test("a changed sheet of its own style reloads the dev page", () => {
  const plugin = atheneStyle({ style: "nova", loadMap: async () => ({}) })
  const { sent, server } = fakeServer()
  ;(plugin.configureServer as (s: unknown) => void).call({}, server)
  const watchChange = plugin.watchChange as (id: string) => void

  watchChange.call({}, sheet("src/styles/athene/style-vega.css"))
  watchChange.call({}, sheet("upstream/styles/style-vega.css"))
  watchChange.call({}, sheet("src/button.tsx"))
  assert.deepEqual(sent, [])

  watchChange.call({}, sheet("upstream/styles/style-nova.css"))
  watchChange.call({}, sheet("src/styles/athene/style-nova.css"))
  // Vite must drop its cached transforms before the page asks for them again.
  assert.deepEqual(sent, [
    "invalidateAll",
    { type: "full-reload" },
    "invalidateAll",
    { type: "full-reload" },
  ])
})

test("both sheets of its style are watched, though the athene sheet does not exist", () => {
  const plugin = atheneStyle({ style: "nova", loadMap: async () => ({}) })
  const watched: string[] = []
  ;(plugin.buildStart as () => void).call({
    addWatchFile: (file: string) => watched.push(file),
  })
  assert.deepEqual(watched, [
    sheet("upstream/styles/style-nova.css"),
    sheet("src/styles/athene/style-nova.css"),
  ])
})

test("a transform that started before a sheet change leaves nothing in the cache", async () => {
  let release!: (map: Record<string, string>) => void
  let loads = 0
  const plugin = atheneStyle({
    style: "nova",
    loadMap: () =>
      loads++ === 0
        ? new Promise((resolve) => (release = resolve))
        : Promise.resolve({ "cn-x": "new" }),
  })
  const transform = plugin.transform as (
    code: string,
    id: string
  ) => Promise<{ code: string } | null>
  const file = path.resolve(import.meta.dirname, "../src/button.tsx")
  const source = 'export const x = <i className="cn-x" />'

  const stale = transform.call({}, source, file)
  // The transform now waits for the old map; the sheet changes meanwhile.
  ;(plugin.watchChange as (id: string) => void).call(
    {},
    sheet("src/styles/athene/style-nova.css")
  )
  release({ "cn-x": "old" })
  assert.match((await stale)?.code ?? "", /"old"/)

  const fresh = await transform.call({}, source, file)
  assert.match(fresh?.code ?? "", /"new"/)
})

// The page sheets' marker becomes the style's classes and the variant of
// that style alone, in the tests (atheneStyle) and in the demo app
// (apps/web/style-loader.mjs). Without the variant every `style-<name>:`
// class compiles to nothing.
const variantOf = (style: string) =>
  `@custom-variant style-${style} (&:where(.style-${style} *));`

test("atheneStyle replaces the marker with the classes and the style's own variant", async () => {
  const plugin = atheneStyle({
    style: "lyra",
    loadMap: async () => ({ "cn-x": "rounded-none p-2" }),
  })
  const transform = plugin.transform as (
    code: string,
    id: string
  ) => Promise<{ code: string } | null>
  const code = (
    await transform.call(
      {},
      `@import "x.css";\n${STYLE_CLASSES_MARKER}\n`,
      sheet("src/internal/test.css")
    )
  )?.code
  assert.ok(code?.includes('@source inline("rounded-none p-2");'), code)
  assert.ok(code?.includes(variantOf("lyra")), code)
  assert.doesNotMatch(code ?? "", /custom-variant style-nova/)
})

// The loader imports @athene-x/ui through apps/web/node_modules, which an
// install of this package alone (.github/workflows/registry.yml) does not
// create. `pnpm check` runs after a full install, so it still runs there.
const webInstalled = existsSync(
  new URL("../../../apps/web/node_modules/@athene-x/ui", import.meta.url)
)

test(
  "the demo app's style-loader replaces the marker with the style's own variant",
  {
    skip: webInstalled ? false : "apps/web is not installed",
  },
  async () => {
    // A URL, not a literal path: the loader is plain JavaScript with no types.
    const loaderUrl = new URL(
      "../../../apps/web/style-loader.mjs",
      import.meta.url
    )
    const { default: styleLoader } = (await import(loaderUrl.href)) as {
      default: (this: unknown, source: string) => void
    }
    const result = await new Promise<string>((resolve, reject) => {
      styleLoader.call(
        {
          resourcePath: "/app/src/app/globals.css",
          getOptions: () => ({ style: "lyra" }),
          addDependency: () => {},
          fs: {
            readFile: (
              file: string,
              done: (error: unknown, data?: string) => void
            ) =>
              readFile(file, "utf8").then(
                (data) => done(null, data),
                (error: unknown) => done(error)
              ),
          },
          async: () => (error: unknown, out?: string) =>
            error ? reject(error) : resolve(out ?? ""),
        },
        `@import "x.css";\n${STYLE_CLASSES_MARKER}\n`
      )
    })
    assert.ok(result.includes(variantOf("lyra")), result.slice(0, 200))
    assert.ok(result.includes("@source inline("))
    assert.doesNotMatch(result, /custom-variant style-nova/)
  }
)
