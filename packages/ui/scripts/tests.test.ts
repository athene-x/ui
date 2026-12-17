// Guards of the browser tests (src/**/*.browser.test.tsx), their helpers
// (src/internal/test.tsx), the smoke suite (src/internal/smoke.test.tsx) and
// our examples (src/components/*.examples.tsx). The alert and helper rules
// came from the guards of the Storybook stories these tests replaced.
import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

const packageDir = path.resolve(import.meta.dirname, "..")
const srcDir = path.join(packageDir, "src")

/** The files under `cwd` (src by default) a glob matches, at least one. */
async function files(pattern: string, cwd: string = srcDir): Promise<string[]> {
  const found: string[] = []
  for await (const f of glob(pattern, { cwd })) {
    found.push(f.split(path.sep).join("/"))
  }
  assert.ok(found.length > 0, `${pattern} matches no file`)
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return found.sort()
}

async function sources(
  names: readonly string[],
  cwd: string = srcDir
): Promise<Record<string, string>> {
  const read: Record<string, string> = {}
  for (const f of names) read[f] = await readFile(path.join(cwd, f), "utf8")
  return read
}

/** Every browser test, relative to src. */
const browserTests = () => files("**/*.browser.test.tsx")

/**
 * The lines of `expect(<x>.queryByRole("alert")).toBeNull()` (also on
 * `within(<x>)`, with an options argument, or ending in
 * `.not.toBeInTheDocument()`) that are not
 * inside `waitFor(`. An error of a Field that Base UI connects leaves with an
 * exit transition (`data-ending-style`), so a bare check passes or fails by
 * timing; one that waits does not. Strings and comments are not parsed: a
 * parenthesis in either could misplace the enclosing call, which no test
 * has near this check.
 */
function unawaitedAlertChecks(source: string): number[] {
  const check =
    /expect\(\s*(?:[\w$.]+|within\([^()]*(?:\([^()]*\)[^()]*)*\))\.queryByRole\(\s*["']alert["']\s*(?:,\s*\{[^}]*\}\s*)?\)\s*\)\s*(?:\.toBeNull\(\)|\.not\.toBeInTheDocument\(\))/g
  const lines: number[] = []
  for (const match of source.matchAll(check)) {
    // Walk back to each unclosed "(" and see whether `waitFor` precedes it.
    let depth = 0
    let waited = false
    for (let index = match.index - 1; index >= 0 && !waited; index--) {
      const char = source[index]
      if (char === ")") depth++
      else if (char === "(") {
        if (depth > 0) depth--
        else waited = /\bwaitFor\s*$/.test(source.slice(0, index))
      }
    }
    if (!waited) {
      lines.push(source.slice(0, match.index).split("\n").length)
    }
  }
  return lines
}

test("unawaitedAlertChecks finds a check that does not wait", () => {
  const bare = `expect(canvas.queryByRole("alert")).toBeNull()`
  assert.deepEqual(unawaitedAlertChecks(`a\nb\n${bare}\n`), [3])
  assert.deepEqual(
    unawaitedAlertChecks(
      `await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())`
    ),
    []
  )
  assert.deepEqual(
    unawaitedAlertChecks(
      [
        "await waitFor(() => {",
        "  doSomething(1)",
        '  expect(canvas.queryByRole("alert"))',
        "    .toBeNull()",
        "})",
      ].join("\n")
    ),
    []
  )
  // A waitFor that closed before the check does not count.
  assert.deepEqual(
    unawaitedAlertChecks(`await waitFor(() => x())\n${bare}`),
    [2]
  )
  // The same check through within(), with options, or as not.toBeInTheDocument().
  for (const wrote of [
    `expect(within(form).queryByRole("alert")).toBeNull()`,
    `expect(within(screen.getByRole("form")).queryByRole("alert")).toBeNull()`,
    `expect(canvas.queryByRole("alert", { hidden: true })).toBeNull()`,
    `expect(canvas.queryByRole("alert")).not.toBeInTheDocument()`,
    `expect(\n  within(form).queryByRole('alert', { name: /x/ })\n).not.toBeInTheDocument()`,
  ]) {
    assert.deepEqual(unawaitedAlertChecks(wrote), [1], wrote)
    assert.deepEqual(
      unawaitedAlertChecks(`await waitFor(() => ${wrote})`),
      [],
      wrote
    )
  }
  // A check of another role is not this rule's.
  assert.deepEqual(
    unawaitedAlertChecks(`expect(canvas.queryByRole("status")).toBeNull()`),
    []
  )
})

test("browser tests and their helpers wait for an alert to leave", async () => {
  const read = await sources([...(await browserTests()), "internal/test.tsx"])
  const found = Object.entries(read).flatMap(([f, source]) =>
    unawaitedAlertChecks(source).map((line) => `${f}:${line}`)
  )
  assert.deepEqual(
    found,
    [],
    'write await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())'
  )
})

/**
 * The `"<line>: <name>"` of each of `names` declared again at column 0 of a
 * source, as `function`, `async function` or `const <name> =`: a test file
 * imports the helpers src/internal/test.tsx exports instead of keeping a
 * copy. Lines are counted in the source as written; declarations inside a
 * test (indented) are not this rule's.
 */
function topLevelRedefinitions(
  source: string,
  names: readonly string[]
): string[] {
  const found: string[] = []
  for (const [index, line] of source.split("\n").entries()) {
    const name = /^(?:(?:async )?function (\w+)|const (\w+) =)/.exec(line)
    const declared = name?.[1] ?? name?.[2]
    if (declared && names.includes(declared)) {
      found.push(`${index + 1}: ${declared}`)
    }
  }
  return found
}

test("topLevelRedefinitions finds a shared helper written again at the top level", () => {
  assert.deepEqual(
    topLevelRedefinitions("async function settled(e) {}", ["settled"]),
    ["1: settled"]
  )
  assert.deepEqual(
    topLevelRedefinitions("const render = () => {}", ["render"]),
    ["1: render"]
  )
  assert.deepEqual(
    topLevelRedefinitions("  const box = el.getBoundingClientRect()", ["box"]),
    []
  )
  assert.deepEqual(
    topLevelRedefinitions('import { box, settled } from "../internal/test"', [
      "box",
      "settled",
    ]),
    []
  )
})

test("browser tests and the smoke suite do not redefine a shared helper", async () => {
  const helpers = await readFile(path.join(srcDir, "internal/test.tsx"), "utf8")
  const names = [
    ...helpers.matchAll(/export (?:async )?function (\w+)/g),
    ...helpers.matchAll(/export const (\w+)/g),
  ].map((match) => match[1]!)
  for (const name of ["render", "settled", "box", "expectNoAxeViolations"]) {
    assert.ok(names.includes(name), name)
  }
  const read = await sources([
    ...(await browserTests()),
    "internal/smoke.test.tsx",
  ])
  const found = Object.entries(read).flatMap(([f, source]) =>
    topLevelRedefinitions(source, names).map((at) => `${f}:${at}`)
  )
  assert.deepEqual(found, [], "import it from src/internal/test.tsx instead")
})

/**
 * The files of `read` (by path) that name `token` but are not in `allowed`.
 */
function readersOutside(
  read: Record<string, string>,
  token: string,
  allowed: ReadonlySet<string>
): string[] {
  return Object.entries(read)
    .filter(([f, text]) => text.includes(token) && !allowed.has(f))
    .map(([f]) => f)
}

test("readersOutside finds a file that names the token outside the list", () => {
  assert.deepEqual(
    readersOutside(
      {
        "src/a.ts": 'import { x } from "./a11y-exceptions"',
        "src/b.ts": "nothing here",
        "src/c.ts": "a11y-exceptions",
      },
      "a11y-exceptions",
      new Set(["src/a.ts"])
    ),
    ["src/c.ts"]
  )
})

/** Every .ts and .tsx file under src, and scripts but its guard tests. */
async function codeFiles(): Promise<Record<string, string>> {
  const fromSrc = [
    ...(await files("**/*.ts")),
    ...(await files("**/*.tsx")),
  ].map((f) => `src/${f}`)
  const fromScripts = (await files("*.ts", path.join(packageDir, "scripts")))
    .filter((f) => !f.endsWith(".test.ts"))
    .map((f) => `scripts/${f}`)
  return sources([...fromSrc, ...fromScripts], packageDir)
}

test("only the smoke runner and the vendor script read a11y-exceptions", async () => {
  // Exceptions apply to upstream's examples only, in the smoke suite; a file
  // of ours that read them could turn axe off for itself. scripts/*.test.ts
  // are the guards, which read the list to check it.
  const read = await codeFiles()
  assert.ok("src/internal/smoke.test.tsx" in read)
  assert.deepEqual(
    readersOutside(
      read,
      "a11y-exceptions",
      new Set([
        "src/examples/a11y-exceptions.ts",
        "src/internal/own-a11y-exceptions.ts",
        "src/internal/smoke.test.tsx",
        "scripts/vendor-upstream.ts",
      ])
    ),
    []
  )
})

test("only the smoke runner reads own-a11y-exceptions", async () => {
  // The exceptions of our own examples apply in the smoke suite only; a
  // browser test, an example or a component that read them could turn axe
  // off for itself.
  const read = await codeFiles()
  assert.ok("src/internal/own-a11y-exceptions.ts" in read)
  assert.deepEqual(
    readersOutside(
      read,
      "own-a11y-exceptions",
      new Set([
        "src/internal/own-a11y-exceptions.ts",
        "src/internal/smoke.test.tsx",
      ])
    ),
    []
  )
})

test("only test.tsx and the smoke runner import axe-core", async () => {
  const read = await codeFiles()
  assert.ok("src/internal/test.tsx" in read)
  const importers = Object.entries(read)
    .filter(([, text]) =>
      /from\s+["']axe-core["']|import\(\s*["']axe-core["']\s*\)/.test(text)
    )
    .map(([f]) => f)
  assert.deepEqual(importers, [
    "src/internal/smoke.test.tsx",
    "src/internal/test.tsx",
  ])
})

/** The lines of a test file that focus, skip or postpone a test or suite. */
function focusedOrSkipped(source: string): number[] {
  const lines: number[] = []
  for (const [index, line] of source.split("\n").entries()) {
    if (
      /\b(?:test|it|describe|suite|bench)\s*\.\s*(?:only|skip|todo|skipIf|runIf|fails)\b/.test(
        line
      ) ||
      /\bskip:\s*true\b/.test(line)
    ) {
      lines.push(index + 1)
    }
  }
  return lines
}

test("focusedOrSkipped finds .only, .skip, .todo, skipIf, .fails and skip: true", () => {
  for (const line of [
    'test.only("x", async () => {})',
    'test.skip("x", async () => {})',
    'test.todo("x")',
    'test.skipIf(true)("x", async () => {})',
    'describe.only("x", () => {})',
    'it.skip("x", () => {})',
    'test.fails("x", async () => {})',
    'test("x", { skip: true }, async () => {})',
  ]) {
    assert.deepEqual(focusedOrSkipped(line), [1], line)
  }
  assert.deepEqual(
    focusedOrSkipped('test("skips the only empty row", async () => {})'),
    []
  )
})

test("no focused or skipped tests", async () => {
  const read = await sources([
    ...(await browserTests()),
    "internal/smoke.test.tsx",
  ])
  const found = Object.entries(read).flatMap(([f, source]) =>
    focusedOrSkipped(source).map((line) => `${f}:${line}`)
  )
  assert.deepEqual(found, [])
})

/** The test-only modules a source imports, which an example must not. */
function testImports(source: string): string[] {
  return [
    ...source.matchAll(
      /(?:from\s+|import\s*\(\s*|import\s+)["']((?:vitest|@testing-library\/[^"']+|vitest\/[^"']+|[./]*internal\/test)(?:\.tsx?)?)["']/g
    ),
  ].map((match) => match[1]!)
}

test("testImports finds vitest, Testing Library and the test helpers", () => {
  assert.deepEqual(
    testImports(
      [
        'import { expect } from "vitest"',
        'import { page } from "vitest/browser"',
        'import { within } from "@testing-library/dom"',
        'import userEvent from "@testing-library/user-event"',
        'import { render } from "../internal/test"',
        'import "../internal/test.tsx"',
      ].join("\n")
    ),
    [
      "vitest",
      "vitest/browser",
      "@testing-library/dom",
      "@testing-library/user-event",
      "../internal/test",
      "../internal/test.tsx",
    ]
  )
  assert.deepEqual(
    testImports(
      [
        'import { Badge } from "@athene-x/ui/components/badge"',
        'import { Example } from "../internal/example"',
        'import { useState } from "react"',
      ].join("\n")
    ),
    []
  )
})

test("examples import no test code", async () => {
  const read = await sources(await files("components/*.examples.tsx"))
  const found = Object.entries(read).flatMap(([f, source]) =>
    testImports(source).map((module) => `${f}: ${module}`)
  )
  assert.deepEqual(found, [], "an example renders in the demo app too")
})

/**
 * Why a source could narrow axe: a call of `axeViolations(` (which takes the
 * rules to turn off), a direct `axe.run(` or `axe.configure(`, or a rule set
 * to `enabled: false`, or a read of an exception list (upstream's or ours).
 * Exceptions apply in the smoke suite only; a browser test or an example of ours checks with
 * `expectNoAxeViolations()`, which turns nothing off.
 */
function axeNarrowing(source: string): string[] {
  const found: string[] = []
  if (/\baxeViolations\s*\(/.test(source)) found.push("calls axeViolations")
  if (/\baxe\s*\.\s*(?:run|configure)\s*\(/.test(source)) {
    found.push("runs or configures axe itself")
  }
  if (/enabled:\s*false/.test(source)) found.push("turns a rule off")
  if (/a11y-exceptions/.test(source)) found.push("reads an exception list")
  return found
}

test("axeNarrowing finds every way a test could turn an axe rule off", () => {
  for (const source of [
    'await axeViolations(document.body, ["color-contrast"])',
    "const found = await axeViolations(container)",
    'await axe.run(document.body, { rules: { "color-contrast": { enabled: false } } })',
    "axe.configure({ rules: [] })",
    'const rules = { "color-contrast": { enabled: false } }',
    'import { ownA11yExceptions } from "../internal/own-a11y-exceptions"',
    'import { a11yExceptions } from "../examples/a11y-exceptions"',
  ]) {
    assert.notDeepEqual(axeNarrowing(source), [], source)
  }
  assert.deepEqual(
    axeNarrowing(
      'import { expectNoAxeViolations } from "../internal/test"\nawait expectNoAxeViolations()'
    ),
    []
  )
})

test("only the smoke suite and test.tsx turn axe rules off", async () => {
  const read = await sources([
    ...(await browserTests()),
    ...(await files("components/*.examples.tsx")),
  ])
  const found = Object.entries(read).flatMap(([f, source]) =>
    axeNarrowing(source).map((reason) => `${f}: ${reason}`)
  )
  assert.deepEqual(
    found,
    [],
    "exceptions apply in the smoke suite only (src/examples/a11y-exceptions.ts for upstream's examples, src/internal/own-a11y-exceptions.ts for ours); use expectNoAxeViolations()"
  )
})
