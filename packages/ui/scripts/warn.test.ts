import assert from "node:assert/strict"
import { afterEach, beforeEach, test, type TestContext } from "node:test"

import { warnOnce } from "../src/lib/warn.ts"

const original = process.env.NODE_ENV

beforeEach(() => {
  process.env.NODE_ENV = "development"
})

afterEach(() => {
  if (original === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = original
})

function spyOnWarn(t: TestContext) {
  const spy = t.mock.method(console, "warn", () => {})
  return () => spy.mock.calls.map((call) => call.arguments)
}

test("warnOnce logs the message with its details", (t) => {
  const calls = spyOnWarn(t)
  const error = new Error("boom")
  warnOnce("warn test: details", error, 42)
  assert.deepEqual(calls(), [["warn test: details", error, 42]])
})

test("warnOnce logs a message once, whatever its details", (t) => {
  const calls = spyOnWarn(t)
  warnOnce("warn test: once", 1)
  warnOnce("warn test: once", 2)
  warnOnce("warn test: once")
  assert.deepEqual(calls(), [["warn test: once", 1]])
})

test("warnOnce logs each different message", (t) => {
  const calls = spyOnWarn(t)
  warnOnce("warn test: first")
  warnOnce("warn test: second")
  warnOnce("warn test: first")
  assert.deepEqual(calls(), [["warn test: first"], ["warn test: second"]])
})

test("warnOnce logs when NODE_ENV is test or unset", (t) => {
  const calls = spyOnWarn(t)
  process.env.NODE_ENV = "test"
  warnOnce("warn test: test env")
  delete process.env.NODE_ENV
  warnOnce("warn test: no env")
  assert.deepEqual(calls(), [["warn test: test env"], ["warn test: no env"]])
})

test("warnOnce is silent in production and doesn't use up the message", (t) => {
  const calls = spyOnWarn(t)
  process.env.NODE_ENV = "production"
  warnOnce("warn test: production")
  warnOnce("warn test: production")
  assert.deepEqual(calls(), [])

  process.env.NODE_ENV = "development"
  warnOnce("warn test: production")
  assert.deepEqual(calls(), [["warn test: production"]])
})
