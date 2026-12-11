import assert from "node:assert/strict"
import { test } from "node:test"

import { settleBuilds } from "./build-registry.ts"

test("settleBuilds waits for every build and names every failure", async () => {
  let slowDone = false
  const slow = new Promise<void>((resolve) =>
    setTimeout(() => {
      slowDone = true
      resolve()
    }, 20)
  )
  await assert.rejects(
    settleBuilds(
      ["a", "b", "c"],
      [
        Promise.reject(new Error("boom a")),
        slow,
        Promise.reject(new Error("boom c")),
      ]
    ),
    /a: boom a\nc: boom c/
  )
  assert.equal(slowDone, true)
})

test("settleBuilds resolves when all builds succeed", async () => {
  await settleBuilds(["a"], [Promise.resolve()])
})
