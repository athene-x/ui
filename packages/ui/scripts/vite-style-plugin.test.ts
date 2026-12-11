import assert from "node:assert/strict"
import path from "node:path"
import { test } from "node:test"

import { checkPreviewCss, STYLE_CLASSES_MARKER } from "./vite-style-plugin.ts"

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
