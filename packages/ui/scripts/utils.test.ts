import assert from "node:assert/strict"
import { test } from "node:test"

import { cn } from "../src/lib/utils.ts"

test("cn joins class names and drops falsy values", () => {
  assert.equal(cn(), "")
  assert.equal(cn("a", "b"), "a b")
  assert.equal(cn("a", false, null, undefined, "", 0, "b"), "a b")
})

test("cn reads arrays and condition objects", () => {
  assert.equal(cn(["a", ["b", false]], { c: true, d: false }), "a b c")
})

test("cn keeps the last of conflicting Tailwind utilities", () => {
  assert.equal(cn("p-2", "p-4"), "p-4")
  assert.equal(cn("px-2 py-1", "p-4"), "p-4")
  assert.equal(cn("text-sm text-red-500", "text-lg"), "text-red-500 text-lg")
  assert.equal(cn("p-2 hover:p-2", "hover:p-4"), "p-2 hover:p-4")
  assert.equal(cn("bg-(--a)", "bg-(--b)"), "bg-(--b)")
})

test("cn leaves unknown class names alone", () => {
  assert.equal(
    cn("card card", "peer/menu-button"),
    "card card peer/menu-button"
  )
})
