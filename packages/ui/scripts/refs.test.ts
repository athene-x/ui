import assert from "node:assert/strict"
import { test } from "node:test"

import { mergeRefs } from "../src/lib/refs.ts"

test("mergeRefs fills object and callback refs and skips missing ones", () => {
  const object = { current: null as string | null }
  const calls: (string | null)[] = []
  const merged = mergeRefs<string>(object, undefined, null, (node) => {
    calls.push(node)
  })
  const cleanup = merged("node")
  assert.equal(object.current, "node")
  assert.deepEqual(calls, ["node"])
  assert.equal(typeof cleanup, "function")
})

test("the cleanup empties refs that have no cleanup of their own", () => {
  const object = { current: null as string | null }
  const calls: (string | null)[] = []
  const cleanup = mergeRefs<string>(object, (node) => {
    calls.push(node)
  })("node")
  ;(cleanup as () => void)()
  assert.equal(object.current, null)
  assert.deepEqual(calls, ["node", null])
})

test("a callback ref's own cleanup runs instead of a call with null", () => {
  const events: string[] = []
  const cleanup = mergeRefs<string>((node) => {
    events.push(`attach ${node}`)
    return () => {
      events.push("cleanup")
    }
  })("node")
  ;(cleanup as () => void)()
  assert.deepEqual(events, ["attach node", "cleanup"])
})

test("mergeRefs with no refs is still a callable ref", () => {
  const cleanup = mergeRefs<string>()("node")
  assert.doesNotThrow(cleanup as () => void)
})
