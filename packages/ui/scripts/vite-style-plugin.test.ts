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
