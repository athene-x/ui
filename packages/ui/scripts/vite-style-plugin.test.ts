import assert from "node:assert/strict"
import path from "node:path"
import { test } from "node:test"

import {
  atheneStyle,
  checkPreviewCss,
  STYLE_CLASSES_MARKER,
} from "./vite-style-plugin.ts"

const previewCss = path.resolve(
  import.meta.dirname,
  "../.storybook/preview.css"
)

test("checkPreviewCss throws when preview.css lost the marker", () => {
  assert.throws(
    () => checkPreviewCss(previewCss, '@import "../src/styles/globals.css";'),
    /must contain/
  )
  assert.doesNotThrow(() =>
    checkPreviewCss(previewCss, `@import "x.css";\n${STYLE_CLASSES_MARKER}\n`)
  )
})

test("checkPreviewCss ignores every other file", () => {
  assert.doesNotThrow(() =>
    checkPreviewCss(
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
    server: { ws: { send: (message: unknown) => sent.push(message) } },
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
  assert.deepEqual(sent, [{ type: "full-reload" }, { type: "full-reload" }])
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
