import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

const packageDir = path.resolve(import.meta.dirname, "..")
const srcDir = path.join(packageDir, "src")

async function files(pattern: string): Promise<string[]> {
  const found: string[] = []
  for await (const f of glob(pattern, { cwd: srcDir })) found.push(f)
  return found
}

test("only upstream.stories.tsx reads the a11y exceptions", async () => {
  const allowed = new Set([
    "examples/upstream.stories.tsx",
    "examples/a11y-exceptions.ts",
  ])
  const readers: string[] = []
  for (const f of [...(await files("**/*.ts")), ...(await files("**/*.tsx"))]) {
    const text = await readFile(path.join(srcDir, f), "utf8")
    if (text.includes("a11y-exceptions") && !allowed.has(f)) readers.push(f)
  }
  assert.deepEqual(readers, [])
})

/**
 * Why a story file could keep axe from checking a story fully, read from the
 * installed addons: `@storybook/addon-a11y` skips the run on
 * `parameters.a11y.disable`, `parameters.a11y.test` "off" (and only warns on
 * "todo"), `globals.a11y.manual` and `globals.ghostStories`, and its
 * `context`, `config` and `options` narrow what axe checks;
 * `@storybook/addon-vitest` runs only stories tagged `test` by default, so a
 * `!test` tag takes a story out of the run. Our stories set no `a11y` key at
 * all: the defaults in .storybook/preview.tsx apply to every one of them.
 */
function axeBypasses(text: string): string[] {
  const code = text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1")
  const found: string[] = []
  if (
    /(?:^|[^\w$-])["']?a11y["']?\s*:/.test(code) ||
    /\.a11y\s*=|\[["']a11y["']\]/.test(code)
  ) {
    found.push("sets an a11y key")
  }
  if (/enabled:\s*false/.test(code)) found.push("turns a rule off")
  if (/["']!test["']/.test(code)) found.push("a !test tag")
  if (/\bghostStories\b/.test(code)) found.push("ghostStories")
  return found
}

test("axeBypasses finds every way a story can skip or narrow axe", () => {
  for (const text of [
    "globals: { a11y: { manual: true } }",
    'parameters: { a11y: { context: { exclude: ["[data-x]"] } } }',
    'parameters: { a11y: { config: { rules: [{ id: "x", selector: "*" }] } } }',
    "parameters: { a11y: { options: { runOnly: [] } } }",
    'parameters: { "a11y": { test: "todo" } }',
    "story.parameters.a11y = { test: 'off' }",
    'tags: ["!test"]',
    "globals: { ghostStories: true }",
  ]) {
    assert.notDeepEqual(axeBypasses(text), [], text)
  }
  // A story about accessibility that does not touch axe's settings.
  assert.deepEqual(
    axeBypasses('// a11y: the icon is decoration\ntags: ["autodocs"]'),
    []
  )
})

test("our stories never turn axe off, narrow it or leave the test run", async () => {
  const offenders: string[] = []
  // Every stories file outside src/examples, whose stories are upstream's.
  const stories = (await files("**/*.stories.tsx")).filter(
    (f) => !f.startsWith("examples/")
  )
  assert.ok(stories.includes("components/button.stories.tsx"))
  for (const f of stories) {
    const text = await readFile(path.join(srcDir, f), "utf8")
    for (const reason of axeBypasses(text)) offenders.push(`${f}: ${reason}`)
  }
  assert.deepEqual(offenders, [])
})

test("only the !test tag takes a story out of the test run", async () => {
  // addon-vitest's tag filter defaults to include ["test"], exclude [] and
  // skip []; options or project tags would add to what leaves the run.
  const config = await readFile(
    path.join(packageDir, "vitest.config.ts"),
    "utf8"
  )
  assert.match(config, /storybookTest\(\{ configDir: "\.storybook" \}\)/)
  const preview = await readFile(
    path.join(packageDir, ".storybook/preview.tsx"),
    "utf8"
  )
  assert.doesNotMatch(preview, /\btags\b/)
})
