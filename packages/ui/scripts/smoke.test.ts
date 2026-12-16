// Keeps the smoke suite from skipping anything quietly: every upstream
// example and every example of ours is rendered in every style and mode, and
// each one leaves a screenshot that scripts/smoke.ts counts.
import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { a11yExceptions } from "../src/examples/a11y-exceptions.ts"
import { ownA11yExceptions } from "../src/internal/own-a11y-exceptions.ts"
import {
  exampleExports,
  exampleName,
  examplesOf,
  expectedShots,
  missingShots,
  OURS_GLOB,
  shotId,
  UPSTREAM_GLOB,
} from "./examples.ts"
import { STYLES } from "./styles.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const internalDir = path.join(packageDir, "src/internal")

/** The files a glob relative to src/internal matches, as written by Vite. */
async function files(pattern: string): Promise<string[]> {
  const found: string[] = []
  for await (const file of glob(pattern, { cwd: internalDir })) {
    found.push(file.split(path.sep).join("/"))
  }
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return found.sort()
}

async function oursWithSource() {
  return Promise.all(
    (await files(OURS_GLOB)).map(async (file) => ({
      file,
      source: await readFile(path.join(internalDir, file), "utf8"),
    }))
  )
}

test("exampleName follows vendor naming", () => {
  assert.equal(exampleName("sidebar-floating-example.tsx"), "SidebarFloating")
  assert.equal(exampleName("../examples/button-example.tsx"), "Button")
  assert.equal(exampleName("input-otp-example.tsx"), "InputOtp")
  assert.equal(exampleName("../components/tag-input.examples.tsx"), "TagInput")
  for (const file of [
    "button.tsx",
    "button.browser.test.tsx",
    "a11y-exceptions.ts",
  ])
    assert.throws(() => exampleName(file), /not an examples file/, file)
})

test("exampleExports reads named function exports", () => {
  assert.deepEqual(
    exampleExports(
      [
        "export function Matrix() {",
        "export function Sizes () {",
        "function Helper() {}",
        "export const Other = () => null",
        "export default function Default() {}",
        "  export function Indented() {}",
      ].join("\n")
    ),
    ["Matrix", "Sizes"]
  )
})

// An examples file outside src/components would be rendered by neither the
// smoke suite nor the gallery, and nothing else would notice.
test("every examples file of ours is one OURS_GLOB matches", async () => {
  const everywhere = await files("../**/*.examples.tsx")
  assert.deepEqual(everywhere, await files(OURS_GLOB))
})

test("expectedShots counts upstream and ours × 2 modes × 8 styles", async () => {
  const upstream = await files(UPSTREAM_GLOB)
  const ours = await oursWithSource()
  assert.ok(upstream.length > 0, UPSTREAM_GLOB)
  assert.ok(ours.length > 0, OURS_GLOB)
  const exports = ours.flatMap(({ source }) => exampleExports(source))
  const shots = expectedShots(examplesOf(upstream, ours), STYLES)
  assert.equal(STYLES.length, 8)
  assert.equal(shots.length, (upstream.length + exports.length) * 2 * 8)
  assert.equal(new Set(shots).size, shots.length, "every shot has its own name")
  assert.ok(
    shots.includes(`nova/${shotId("Badge", "BadgeExample", "dark")}.png`)
  )
  assert.deepEqual(
    expectedShots(
      examplesOf(
        ["../examples/button-example.tsx"],
        [
          {
            file: "../components/x.examples.tsx",
            source: "export function A() {}",
          },
        ]
      ),
      ["nova", "lyra"]
    ),
    [
      "nova/Button.ButtonExample.light.png",
      "nova/Button.ButtonExample.dark.png",
      "nova/X.A.light.png",
      "nova/X.A.dark.png",
      "lyra/Button.ButtonExample.light.png",
      "lyra/Button.ButtonExample.dark.png",
      "lyra/X.A.light.png",
      "lyra/X.A.dark.png",
    ]
  )
})

test("missingShots lists every absent shot", () => {
  assert.deepEqual(
    missingShots(["a.png", "b.png", "c.png"], ["b.png", "x.png"]),
    ["a.png", "c.png"]
  )
  assert.deepEqual(missingShots(["a.png"], ["a.png"]), [])
})

test("every a11y exception key names an upstream example and a mode", async () => {
  const keys = new Set(
    (await files(UPSTREAM_GLOB)).flatMap((file) =>
      ["Light", "Dark"].map((mode) => `${exampleName(file)}${mode}`)
    )
  )
  const unknown = Object.keys(a11yExceptions).filter((key) => !keys.has(key))
  assert.ok(Object.keys(a11yExceptions).length > 0)
  assert.deepEqual(unknown, [], "an exception that is never applied")
})

test("every own a11y exception key names an example of ours and a mode", async () => {
  const keys = new Set(
    (await oursWithSource()).flatMap(({ file, source }) =>
      exampleExports(source).flatMap((example) =>
        ["light", "dark"].map(
          (mode) => `${exampleName(file)}/${example} ${mode}`
        )
      )
    )
  )
  assert.ok(keys.has("TagInput/Basic light"))
  const unknown = Object.keys(ownA11yExceptions).filter((key) => !keys.has(key))
  assert.deepEqual(unknown, [], "an exception that is never applied")
})

/** The string literal each `import.meta.glob(` call is given first. */
function globLiterals(source: string): string[] {
  return [
    ...source.matchAll(
      /import\.meta\.glob(?:<(?:[^<>]|<[^<>]*>)*>)?\(\s*"([^"]*)"/g
    ),
  ].map((match) => match[1]!)
}

test("the runner globs exactly UPSTREAM_GLOB and OURS_GLOB", async () => {
  assert.deepEqual(
    globLiterals(
      'import.meta.glob<{ a: 1 }>(\n  "../x/*.tsx",\n  { eager: true }\n)'
    ),
    ["../x/*.tsx"]
  )
  const runner = await readFile(
    path.join(internalDir, "smoke.test.tsx"),
    "utf8"
  )
  assert.deepEqual(globLiterals(runner), [UPSTREAM_GLOB, OURS_GLOB])
  const config = await readFile(
    path.join(packageDir, "vitest.smoke.config.ts"),
    "utf8"
  )
  assert.match(config, /include: \["src\/internal\/smoke\.test\.tsx"\]/)
  assert.match(config, /projects: STYLES\.map\(/)
})

/**
 * What breaks the shape of an examples file: only `export function
 * <PascalName>() {` declarations, at least one, no default export and no
 * other export.
 */
function examplesShapeProblems(source: string): string[] {
  const problems: string[] = []
  const exports = source.split("\n").filter((line) => /^export\b/.test(line))
  if (exports.length === 0) problems.push("exports nothing")
  for (const line of exports) {
    if (!/^export function [A-Z][A-Za-z0-9]*\(\) \{/.test(line)) {
      problems.push(`not an argument-less PascalCase function: ${line}`)
    }
  }
  return problems
}

test("examplesShapeProblems finds every other kind of export", () => {
  assert.deepEqual(examplesShapeProblems("export function Matrix() {\n}"), [])
  for (const source of [
    "",
    "export function matrix() {}",
    "export function Matrix(props) {}",
    "export function Matrix({ size }: Props) {}",
    "export default function Matrix() {}",
    "export const Matrix = () => null",
    "export { Matrix }",
  ]) {
    assert.notDeepEqual(examplesShapeProblems(source), [], source)
  }
})

test("every examples file exports only argument-less PascalCase functions", async () => {
  const ours = await oursWithSource()
  assert.ok(ours.length > 0, OURS_GLOB)
  const problems = ours.flatMap(({ file, source }) =>
    examplesShapeProblems(source).map((problem) => `${file}: ${problem}`)
  )
  assert.deepEqual(problems, [])
})
