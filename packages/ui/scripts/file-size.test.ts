import assert from "node:assert/strict"
import { test } from "node:test"

import { formatFileSize } from "../src/lib/file-size.ts"

// The strings are what `Intl` gives for en, checked against the old
// `defaultFormatSize` (FileUpload before the rebuild) that this function replaces.
test("formatFileSize writes bytes in full and larger sizes in short units", () => {
  assert.equal(formatFileSize(0), "0 bytes")
  assert.equal(formatFileSize(1), "1 byte")
  assert.equal(formatFileSize(500), "500 bytes")
  assert.equal(formatFileSize(1023), "1,023 bytes")
  assert.equal(formatFileSize(1024), "1 kB")
  assert.equal(formatFileSize(1536), "1.5 kB")
  assert.equal(formatFileSize(1024 ** 2), "1 MB")
  assert.equal(formatFileSize(2.4 * 1024 ** 2), "2.4 MB")
  assert.equal(formatFileSize(10 * 1024 ** 3), "10 GB")
})

test("formatFileSize moves up a unit when the rounded value reaches 1,024", () => {
  assert.equal(formatFileSize(1024 ** 2 - 1), "1 MB")
  assert.equal(formatFileSize(1024 ** 3 - 1), "1 GB")
  assert.equal(formatFileSize(1023.96 * 1024), "1 MB")
  assert.equal(formatFileSize(1023.9 * 1024), "1,023.9 kB")
})

test("formatFileSize stops at gigabytes", () => {
  assert.equal(formatFileSize(2048 * 1024 ** 3), "2,048 GB")
})
