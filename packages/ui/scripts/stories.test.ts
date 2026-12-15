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

/** A source without its comments. */
function code(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1")
}

/**
 * Files under src that may name `a11y`: the generated example stories, which
 * turn off the rules their exceptions list, and the exceptions themselves.
 */
const A11Y_TOKEN_EXEMPT: ReadonlySet<string> = new Set([
  "examples/upstream.stories.tsx",
  "examples/a11y-exceptions.ts",
])

/**
 * Whether a source names `a11y` outside its comments. Our code has no reason
 * to: `a11y` is addon-a11y's key in parameters and globals, and a setting can
 * reach a story by a key, by the shorthand `globals: { a11y }` or by a spread
 * of an object written in another file. Reading the token in every file under
 * src catches all three.
 */
function namesA11y(text: string): boolean {
  return /(?<![\w$])a11y(?![\w$])/.test(code(text))
}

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
  const source = code(text)
  const found: string[] = []
  if (namesA11y(source)) found.push("an a11y token")
  if (/enabled:\s*false/.test(source)) found.push("turns a rule off")
  if (/["']!test["']/.test(source)) found.push("a !test tag")
  if (/\bghostStories\b/.test(source)) found.push("ghostStories")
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

/**
 * What keeps axe from checking our stories fully, in files under src by path
 * relative to src: an `a11y` token in any `.ts` or `.tsx` file but the two in
 * A11Y_TOKEN_EXEMPT, and every reason `axeBypasses` gives in a stories file
 * outside src/examples, whose stories are upstream's.
 */
function axeOffenders(sources: Record<string, string>): string[] {
  const offenders: string[] = []
  for (const [f, text] of Object.entries(sources)) {
    if (f.endsWith(".stories.tsx") && !f.startsWith("examples/")) {
      for (const reason of axeBypasses(text)) offenders.push(`${f}: ${reason}`)
    } else if (!A11Y_TOKEN_EXEMPT.has(f) && namesA11y(text)) {
      offenders.push(`${f}: an a11y token`)
    }
  }
  return offenders
}

test("axeOffenders finds a11y settings passed by shorthand or from another file", () => {
  assert.deepEqual(
    axeOffenders({
      "components/x.stories.tsx": `const a11y = { test: "off" }
export const Quiet = { globals: { a11y } }
`,
    }),
    ["components/x.stories.tsx: an a11y token"]
  )
  assert.deepEqual(
    axeOffenders({
      "components/y.stories.tsx": `import { quiet } from "../internal/quiet"
export const Quiet = { parameters: { ...quiet } }
`,
      "internal/quiet.ts": `export const quiet = { a11y: { test: "off" } }\n`,
    }),
    ["internal/quiet.ts: an a11y token"]
  )
  // The generated example stories and the exceptions they read may name it.
  assert.deepEqual(
    axeOffenders({
      "examples/upstream.stories.tsx": "parameters: { a11y: {} }",
      "examples/a11y-exceptions.ts": "export const a11yExceptions = {}",
      "examples/button-example.tsx": "const a11y = 1",
    }),
    ["examples/button-example.tsx: an a11y token"]
  )
})

test("our stories never turn axe off, narrow it or leave the test run", async () => {
  const sources: Record<string, string> = {}
  for (const f of [...(await files("**/*.ts")), ...(await files("**/*.tsx"))]) {
    sources[f] = await readFile(path.join(srcDir, f), "utf8")
  }
  assert.ok("components/button.stories.tsx" in sources)
  assert.deepEqual(axeOffenders(sources), [])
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

/**
 * The lines of `expect(<x>.queryByRole("alert")).toBeNull()` (also on
 * `within(<x>)`, with an options argument, or ending in
 * `.not.toBeInTheDocument()`) that are not
 * inside `waitFor(`. An error of a Field that Base UI connects leaves with an
 * exit transition (`data-ending-style`), so a bare check passes or fails by
 * timing; one that waits does not. Strings and comments are not parsed: a
 * parenthesis in either could misplace the enclosing call, which no story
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
  const bare = `await expect(canvas.queryByRole("alert")).toBeNull()`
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

test("stories wait for an alert to leave", async () => {
  const stories = await files("**/*.stories.tsx")
  assert.ok(stories.includes("components/field.stories.tsx"))
  const found: string[] = []
  for (const f of stories) {
    const source = await readFile(path.join(srcDir, f), "utf8")
    for (const line of unawaitedAlertChecks(source)) found.push(`${f}:${line}`)
  }
  assert.deepEqual(
    found,
    [],
    'write await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())'
  )
})

/**
 * The `"<line>: <name>"` of each of `names` declared again at column 0 of a
 * source, as `function`, `async function` or `const <name> =`: a story file
 * imports the helpers src/internal/story.ts exports instead of keeping a
 * copy. Lines are counted in the source as written; declarations inside a
 * story (indented) are not this rule's.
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
    topLevelRedefinitions("  const box = el.getBoundingClientRect()", ["box"]),
    []
  )
  assert.deepEqual(
    topLevelRedefinitions('import { box, settled } from "../internal/story"', [
      "box",
      "settled",
    ]),
    []
  )
})

test("stories do not redefine a shared helper", async () => {
  const helpers = await readFile(path.join(srcDir, "internal/story.ts"), "utf8")
  const names = [
    ...helpers.matchAll(/export (?:async )?function (\w+)/g),
    ...helpers.matchAll(/export const (\w+)/g),
  ].map((match) => match[1]!)
  assert.ok(names.includes("settled") && names.includes("box"))
  const stories = await files("**/*.stories.tsx")
  assert.ok(stories.includes("components/stepper.stories.tsx"))
  const found: string[] = []
  for (const f of stories) {
    const source = await readFile(path.join(srcDir, f), "utf8")
    for (const at of topLevelRedefinitions(source, names))
      found.push(`${f}:${at}`)
  }
  assert.deepEqual(found, [], "import it from src/internal/story.ts instead")
})
