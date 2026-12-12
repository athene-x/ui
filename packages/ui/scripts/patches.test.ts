// Keeps the "Patches" list in UPSTREAM.md exact and guards the rule that our
// changes only add to upstream (see UPSTREAM.md). The files upstream would
// give us are written once, with `vendor-upstream.ts --write-src=<dir>`, into
// a temporary directory that is removed when the file's tests end, whether
// they pass or fail. The directory is outside the repo: oxfmt finds the
// repo's config from the working directory (packages/ui), not from the path
// it formats, so the files come out formatted exactly like src/.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"

import { knownPatches } from "./compare-upstream.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const repoDir = path.resolve(packageDir, "../..")

/** Examples patched only so they typecheck under noUncheckedIndexedAccess. */
const TYPECHECK_PATCHES: readonly string[] = [
  "src/examples/chart-example.tsx",
  "src/examples/field-example.tsx",
  "src/examples/sidebar-icon-example.tsx",
  "src/examples/toggle-group-example.tsx",
]

/** Rules that .oxlintrc.json turns off for upstream's code, not for ours. */
const A11Y_RULES_FOR_OUR_CODE: readonly string[] = [
  "jsx-a11y/anchor-is-valid",
  "jsx-a11y/click-events-have-key-events",
  "jsx-a11y/control-has-associated-label",
  "jsx-a11y/img-redundant-alt",
  "jsx-a11y/no-noninteractive-element-interactions",
  "jsx-a11y/no-noninteractive-tabindex",
  "jsx-a11y/prefer-tag-over-role",
]

/**
 * Attributes (full names, such as `data-icon`) a file adds on purpose although
 * an upstream ancestor selector reacts to them, by `src/` path.
 */
const ALLOWED_REACTIVE_ATTRIBUTES: Record<string, string[]> = {
  // The startIcon/endIcon wrappers, so that upstream's own icon padding
  // (has-data-[icon=inline-start]) applies to them.
  "src/components/button.tsx": ["data-icon"],
}

let tempDir = ""
let treeDir = ""

before(async () => {
  tempDir = await mkdtemp(path.join(tmpdir(), "athene-patches-test-"))
  treeDir = path.join(tempDir, "tree")
  execFileSync(
    "node",
    ["scripts/vendor-upstream.ts", `--write-src=${treeDir}`],
    {
      cwd: packageDir,
      stdio: "pipe",
    }
  )
})

after(async () => {
  if (tempDir) await rm(tempDir, { recursive: true, force: true })
})

function sorted(values: Iterable<string>): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a copy; lib lacks toSorted
  return [...values].sort()
}

async function patches(): Promise<Set<string>> {
  return knownPatches(
    await readFile(path.join(packageDir, "UPSTREAM.md"), "utf8")
  )
}

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  return sorted(
    entries
      .filter((entry) => entry.isFile())
      .map((entry) =>
        path.relative(dir, path.join(entry.parentPath, entry.name))
      )
  )
}

async function readOrUndefined(file: string): Promise<string | undefined> {
  return readFile(file, "utf8").catch(() => undefined)
}

/** Patched files directly in src/components, such as `src/components/button.tsx`. */
async function patchedComponents(): Promise<string[]> {
  return [...(await patches())].filter((file) =>
    /^src\/components\/[^/]+\.tsx$/.test(file)
  )
}

/**
 * `src/components/<name>-client.tsx` for `src/components/<name>.tsx`: the
 * part of a component we changed that needs the client (UPSTREAM.md). The
 * guards below count it as part of `<name>.tsx`.
 */
function clientPartOf(file: string): string {
  return file.replace(/\.tsx$/, "-client.tsx")
}

/** A component's source, followed by its client part's if it has one. */
async function withClientPart(file: string): Promise<string | undefined> {
  const own = await readOrUndefined(path.join(packageDir, file))
  const client = await readOrUndefined(
    path.join(packageDir, clientPartOf(file))
  )
  return client === undefined ? own : `${own ?? ""}\n${client}`
}

/** Whether the first statement is the "use client" directive. */
function startsWithUseClient(source: string): boolean {
  // Each comment is matched whole, so a comment that mentions the directive
  // is not read as the directive.
  return /^(?:\s+|\/\/[^\n]*(?:\n|$)|\/\*(?:[^*]|\*(?!\/))*\*\/)*["']use client["']/.test(
    source
  )
}

test("Patches lists exactly the files that differ from upstream", async () => {
  const differing = new Set<string>()
  for (const relative of await filesUnder(treeDir)) {
    const ours = await readOrUndefined(path.join(packageDir, "src", relative))
    const theirs = await readFile(path.join(treeDir, relative), "utf8")
    if (ours !== theirs) differing.add(`src/${relative}`)
  }
  const listed = await patches()
  assert.deepEqual(
    sorted(differing).filter((file) => !listed.has(file)),
    [],
    "files that differ from upstream but are not under Patches in UPSTREAM.md"
  )
  assert.deepEqual(
    sorted(listed).filter((file) => !differing.has(file)),
    [],
    "files under Patches in UPSTREAM.md that do not differ from upstream"
  )
})

test("no upstream example is patched for our API", async () => {
  const examples = [...(await patches())].filter((file) =>
    file.startsWith("src/examples/")
  )
  assert.deepEqual(
    examples.filter((file) => !TYPECHECK_PATCHES.includes(file)),
    [],
    "an example breaks when a component stops behaving like upstream: fix the component"
  )
})

/**
 * What an upstream selector reacts to on another element than the one that
 * carries it, by attribute name without `data-`: `any` when a selector reacts
 * to the attribute whatever its value, and the values selectors name.
 */
type Reactive = Map<string, { any: boolean; values: Set<string> }>

function addReactive(into: Reactive, name: string, value?: string) {
  const entry = into.get(name) ?? { any: false, values: new Set<string>() }
  if (value === undefined) entry.any = true
  else entry.values.add(value.replace(/^["']|["']$/g, ""))
  into.set(name, entry)
}

/** `[data-x]` and `[data-x=v]` selectors in CSS text, as [name, value?]. */
function attributeSelectors(text: string): [string, string | undefined][] {
  return [
    ...text.matchAll(/\[data-([a-z][a-z0-9-]*)(?:([~|^$*]?)=([^\]]*))?\]/g),
  ].map((match) => [
    match[1]!,
    // [data-x^=v] and the like react to more than one value.
    match[2] ? undefined : match[3],
  ])
}

/**
 * The attributes behind each bracket-less variant shadcn defines in the
 * tailwind.css our `tokens` item imports, such as `data-horizontal` for
 * `[data-orientation="horizontal"]`. A bracket-less name without such a
 * variant is Tailwind's own `[data-x]`.
 */
const BRACKETLESS_VARIANTS: ReadonlyMap<
  string,
  [string, string | undefined][]
> = new Map(
  [
    ...readFileSync(
      path.join(packageDir, "node_modules/shadcn/dist/tailwind.css"),
      "utf8"
    ).matchAll(/@custom-variant\s+data-([a-z][a-z0-9-]*)\s*\{([\s\S]*?)@slot/g),
  ].map((match) => [
    match[1]!,
    // What a :not(…) excludes is not what the variant reacts to.
    attributeSelectors(match[2]!.replace(/:not\([^)]*\)/g, "")),
  ])
)

/**
 * Reads the selector forms that react to an attribute of a child, a parent or
 * a sibling (Global Constraints): `has-`, `group-has-`, `in-`, `*:` and `**:`
 * with `data-[x]`, `data-[x=v]` or a bracket-less `data-x` (through
 * BRACKETLESS_VARIANTS), and any `[data-x]` or `[data-x=v]` attribute
 * selector, as in `has-[>[data-slot=field]]` or `[[data-slot=code-block]>&]`.
 */
function collectReactive(text: string, into: Reactive = new Map()): Reactive {
  for (const match of text.matchAll(
    /(?:\b(?:has|in)-|\*{1,2}:)data-(?:\[([a-z][a-z0-9-]*)(?:=([^\]]*))?\]|([a-z][a-z0-9-]*))/g
  )) {
    if (match[1] !== undefined) {
      addReactive(into, match[1], match[2])
      continue
    }
    for (const [name, value] of BRACKETLESS_VARIANTS.get(match[3]!) ?? [
      [match[3]!, undefined],
    ]) {
      addReactive(into, name, value)
    }
  }
  for (const [name, value] of attributeSelectors(text)) {
    addReactive(into, name, value)
  }
  return into
}

/**
 * Every part we add carries a `data-slot` (Global Constraints), and upstream
 * has selectors such as ButtonGroup's `*:data-slot` that react to any slot.
 * So `slot` is checked by value only: a new part's slot must not be a value
 * an upstream selector names. What a bare `[data-slot]` selector does to a
 * new part is for review (button-client.tsx's live region has no slot for
 * that reason).
 */
function reactsTo(
  reactive: Reactive,
  name: string,
  literal: string | undefined
): boolean {
  const entry = reactive.get(name)
  if (!entry) return false
  if (entry.any && name !== "slot") return true
  // A value worked out at runtime could be any of them.
  if (literal === undefined) return entry.any || entry.values.size > 0
  return entry.values.has(literal)
}

/** Removes comments, so that a comment naming an attribute is not read. */
function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1")
}

/** The text from `open` (an index of `{`) to its matching `}`, both included. */
function balanced(source: string, open: number): string {
  let depth = 0
  for (let index = open; index < source.length; index++) {
    if (source[index] === "{") depth++
    else if (source[index] === "}" && --depth === 0) {
      return source.slice(open, index + 1)
    }
  }
  return source.slice(open)
}

/** Splits `{ a, b: c, ...d }`'s inside at its top-level commas. */
function objectEntries(object: string): string[] {
  const inside = object.slice(1, -1)
  const found: string[] = []
  let depth = 0
  let start = 0
  for (let index = 0; index < inside.length; index++) {
    const char = inside[index]!
    if ("{[(".includes(char)) depth++
    else if ("}])".includes(char)) depth--
    else if (char === "," && depth === 0) {
      found.push(inside.slice(start, index))
      start = index + 1
    }
  }
  found.push(inside.slice(start))
  return found.map((entry) => entry.trim()).filter(Boolean)
}

/**
 * A value as written: `"v"` for a string literal (with `literal` set), the
 * expression otherwise, whitespace collapsed, so ours and upstream's compare.
 */
function valueOf(text: string | undefined): {
  key: string
  literal?: string
} {
  const trimmed = (text ?? "").trim().replace(/\s+/g, " ")
  const quoted = /^\{?\s*(["'])(.*)\1\s*\}?$/.exec(trimmed)
  if (quoted) return { key: `"${quoted[2]}"`, literal: quoted[2] }
  return { key: trimmed.replace(/^\{\s*|\s*\}$/g, "") }
}

type Assignment = { name: string; key: string; literal?: string }

/**
 * The `data-*` attributes a stretch of source assigns: JSX attributes
 * (`data-x="v"`, `data-x={v}`, a bare `data-x`), object keys (`"data-x": v`)
 * and the keys of a `state: { … }` object, which useRender renders as
 * `data-<key>`. Selector text in a class name is not an assignment.
 */
function assignments(source: string): Assignment[] {
  const found: Assignment[] = []
  for (const match of source.matchAll(
    /(?<=\s)data-([a-z][a-z0-9-]*)(?:=("[^"]*"|'[^']*'|\{)|(?=\s*(?:\/?>|\n)))/g
  )) {
    const raw =
      match[2] === "{"
        ? balanced(source, match.index + match[0].length - 1)
        : (match[2] ?? '"true"')
    found.push({ name: match[1]!, ...valueOf(raw) })
  }
  for (const match of source.matchAll(
    /["']data-([a-z][a-z0-9-]*)["']\s*:\s*("[^"]*"|'[^']*'|[^,}\n]+)/g
  )) {
    found.push({ name: match[1]!, ...valueOf(match[2]) })
  }
  for (const match of source.matchAll(/\bstate:\s*\{/g)) {
    const object = balanced(source, match.index + match[0].length - 1)
    for (const entry of objectEntries(object)) {
      if (entry.startsWith("...")) continue
      const [, key, value] = /^["']?([\w$-]+)["']?\s*(?::\s*([\s\S]*))?$/.exec(
        entry
      ) ?? [undefined, undefined, undefined]
      if (key === undefined) continue
      found.push({ name: key, ...valueOf(value ?? key) })
    }
  }
  return found
}

/**
 * The top-level declarations of a file by name (`function X`, `const x`),
 * each with its source. A name declared twice gets both sources.
 */
function declarations(source: string): Map<string, string> {
  const text = withoutComments(source)
  const starts = [
    ...text.matchAll(
      /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?\s*([\w$]+)|(?:const|let|var)\s+([\w$]+))/gm
    ),
  ]
  const map = new Map<string, string>()
  starts.forEach((match, index) => {
    const name = (match[1] ?? match[2])!
    const body = text.slice(match.index, starts[index + 1]?.index)
    map.set(name, `${map.get(name) ?? ""}\n${body}`)
  })
  return map
}

/**
 * The reactive attributes `ours` assigns that upstream's part of the same
 * name does not, as `<Part>: data-<name>`. Parts are top-level declarations;
 * a part upstream does not have counts every attribute it assigns.
 */
function addedReactiveAttributes(
  ours: string,
  theirs: string,
  reactive: Reactive,
  allowed: readonly string[] = []
): string[] {
  const theirParts = declarations(theirs)
  const added: string[] = []
  for (const [part, source] of declarations(ours)) {
    const left = assignments(theirParts.get(part) ?? "")
    for (const assignment of assignments(source)) {
      const same = left.findIndex(
        (other) =>
          other.name === assignment.name && other.key === assignment.key
      )
      if (same !== -1) {
        left.splice(same, 1)
        continue
      }
      if (
        reactsTo(reactive, assignment.name, assignment.literal) &&
        !allowed.includes(`data-${assignment.name}`)
      ) {
        added.push(`${part}: data-${assignment.name}`)
      }
    }
  }
  return added
}

async function reactiveAttributes(): Promise<Reactive> {
  const upstream = path.join(packageDir, "upstream")
  const files = [
    ...(await readdir(path.join(upstream, "styles")))
      .filter((name) => /^style-.*\.css$/.test(name))
      .map((name) => path.join(upstream, "styles", name)),
    ...(await readdir(path.join(upstream, "base/ui"))).map((name) =>
      path.join(upstream, "base/ui", name)
    ),
  ]
  const reactive: Reactive = new Map()
  for (const file of files)
    collectReactive(await readFile(file, "utf8"), reactive)
  return reactive
}

const FIXTURE_REACTIVE = collectReactive(
  [
    '"has-data-[slot=card-footer]:pb-0 has-data-[icon=inline-start]:pl-2"',
    '"has-data-checked:bg-primary/5 in-data-selected:font-medium"',
    '"group-has-data-horizontal/field:items-center **:data-[size=sm]:h-7"',
    '"has-[>[data-disabled]]:opacity-50 [[data-status=error]]:text-red"',
    '"in-data-numbered:mr-1 *:data-slot:rounded-none"',
  ].join("\n")
)

test("the reactive scan reads every selector form upstream uses", () => {
  for (const name of [
    "slot",
    "icon",
    "checked",
    "selected",
    "size",
    "disabled",
    "status",
    "numbered",
  ]) {
    assert.ok(FIXTURE_REACTIVE.has(name), `data-${name}`)
  }
  // shadcn's data-horizontal variant is [data-orientation="horizontal"].
  assert.deepEqual(
    [...(FIXTURE_REACTIVE.get("orientation")?.values ?? [])],
    ["horizontal"]
  )
  assert.equal(FIXTURE_REACTIVE.has("horizontal"), false)
  // A selector on the element itself is not about a child.
  assert.equal(collectReactive('"data-[spacing=0]:p-0"').size, 0)
})

const UPSTREAM_BADGE = `function Badge({ variant = "default", render, ...props }) {
  return useRender({
    defaultTagName: "span",
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

function BadgeGroup(props) {
  return <div data-slot="badge-group" data-checked={props.checked} />
}
`

function withState(state: string): string {
  return UPSTREAM_BADGE.replace(
    /state: \{[\s\S]*?\},/,
    `state: {\n      ${state}\n    },`
  )
}

test("an added attribute is found in useRender's state", () => {
  // Our own name, through state: not reactive.
  assert.deepEqual(
    addedReactiveAttributes(
      withState('slot: "badge", variant, appearance: effective'),
      UPSTREAM_BADGE,
      FIXTURE_REACTIVE
    ),
    []
  )
  // `size` added to state becomes data-size, which upstream reacts to.
  assert.deepEqual(
    addedReactiveAttributes(
      withState('slot: "badge", variant, size'),
      UPSTREAM_BADGE,
      FIXTURE_REACTIVE
    ),
    ["Badge: data-size"]
  )
  // `variant` added to a state that upstream's part does not have.
  assert.deepEqual(
    addedReactiveAttributes(
      withState('slot: "badge"').replace(
        /function BadgeGroup[\s\S]*$/,
        `function BadgeGroup(props) {
  return useRender({ render: props.render, state: { slot: "badge-group", variant: props.variant } })
}
`
      ),
      withState('slot: "badge"'),
      new Map([
        ...FIXTURE_REACTIVE,
        ["variant", { any: true, values: new Set<string>() }],
      ])
    ),
    ["BadgeGroup: data-variant"]
  )
})

test("an attribute counts on the part that assigns it, not anywhere in the file", () => {
  // Upstream's BadgeGroup sets data-checked; Badge does not.
  const ours = UPSTREAM_BADGE.replace(
    'defaultTagName: "span",',
    'defaultTagName: "span",\n    props: { "data-checked": props.checked },'
  )
  assert.deepEqual(
    addedReactiveAttributes(ours, UPSTREAM_BADGE, FIXTURE_REACTIVE),
    ["Badge: data-checked"]
  )
  const jsx = `${UPSTREAM_BADGE}
function BadgeLabel(props) {
  return <span data-slot="badge-label" data-orientation={props.orientation} />
}
`
  assert.deepEqual(
    addedReactiveAttributes(jsx, UPSTREAM_BADGE, FIXTURE_REACTIVE),
    ["BadgeLabel: data-orientation"]
  )
})

test("a new part's data-slot is allowed unless upstream reacts to its value", () => {
  const part = (slot: string) => `${UPSTREAM_BADGE}
function BadgeExtra() {
  return <span data-slot="${slot}" className="has-data-[slot=badge-extra]:flex [&>[data-checked]]:p-1" />
}
`
  assert.deepEqual(
    addedReactiveAttributes(
      part("badge-extra"),
      UPSTREAM_BADGE,
      FIXTURE_REACTIVE
    ),
    []
  )
  assert.deepEqual(
    addedReactiveAttributes(
      part("card-footer"),
      UPSTREAM_BADGE,
      FIXTURE_REACTIVE
    ),
    ["BadgeExtra: data-slot"]
  )
})

test("an attribute allowed by name is not reported", () => {
  const ours = `${UPSTREAM_BADGE}
function BadgeIcon() {
  return <span data-icon="inline-start" />
}
`
  assert.deepEqual(
    addedReactiveAttributes(ours, UPSTREAM_BADGE, FIXTURE_REACTIVE),
    ["BadgeIcon: data-icon"]
  )
  assert.deepEqual(
    addedReactiveAttributes(ours, UPSTREAM_BADGE, FIXTURE_REACTIVE, [
      "data-icon",
    ]),
    []
  )
})

test("we add no attribute that an upstream ancestor selector reacts to", async () => {
  const reactive = await reactiveAttributes()
  for (const name of [
    "variant",
    "size",
    "slot",
    "icon",
    "checked",
    "selected",
    "numbered",
    "wrap",
    "disabled",
    "status",
    "orientation",
  ]) {
    assert.ok(reactive.has(name), `the scan found data-${name}`)
  }
  const added: string[] = []
  for (const file of await patches()) {
    if (!file.startsWith("src/components/")) continue
    // Upstream's one file against ours and its client part together.
    const ours = (await withClientPart(file)) ?? ""
    const theirs =
      (await readOrUndefined(path.join(treeDir, file.slice("src/".length)))) ??
      ""
    for (const found of addedReactiveAttributes(
      ours,
      theirs,
      reactive,
      ALLOWED_REACTIVE_ATTRIBUTES[file]
    )) {
      added.push(`${file}: ${found}`)
    }
  }
  assert.deepEqual(
    added,
    [],
    "a selector in upstream's style would restyle an upstream parent"
  )
})

function isOff(value: unknown): boolean {
  return value === "off" || (Array.isArray(value) && value[0] === "off")
}

type Override = { files: string[]; rules?: Record<string, unknown> }

test("components we changed are linted for a11y", async () => {
  const config = JSON.parse(
    await readFile(path.join(repoDir, ".oxlintrc.json"), "utf8")
  ) as { overrides: Override[] }
  let lastOff = -1
  config.overrides.forEach((override, index) => {
    if (A11Y_RULES_FOR_OUR_CODE.some((rule) => isOff(override.rules?.[rule]))) {
      lastOff = index
    }
  })
  const lintingOverrides = config.overrides.filter(
    (override, index) =>
      index > lastOff &&
      A11Y_RULES_FOR_OUR_CODE.every(
        (rule) => override.rules?.[rule] === "error"
      )
  )
  const missing: string[] = []
  for (const file of await patches()) {
    if (!file.startsWith("src/components/")) continue
    const own = lintingOverrides.filter((override) =>
      override.files.includes(`packages/ui/${file}`)
    )
    if (own.length === 0) {
      missing.push(file)
      continue
    }
    // A client part is linted with its component, in the same override.
    const client = clientPartOf(file)
    if (
      (await readOrUndefined(path.join(packageDir, client))) !== undefined &&
      !own.some((override) => override.files.includes(`packages/ui/${client}`))
    ) {
      missing.push(client)
    }
  }
  assert.deepEqual(
    missing,
    [],
    "add an override after the one that turns the rules off, setting all seven to error, with these files (a client part in its component's override)"
  )
})

test("a changed component keeps upstream's directive", async () => {
  const changed: string[] = []
  for (const file of await patchedComponents()) {
    const ours = await readOrUndefined(path.join(packageDir, file))
    const theirs = await readOrUndefined(
      path.join(treeDir, file.slice("src/".length))
    )
    if (ours === undefined || theirs === undefined) continue
    if (startsWithUseClient(ours) !== startsWithUseClient(theirs)) {
      changed.push(
        `${file}: ${startsWithUseClient(ours) ? "adds" : "drops"} "use client"`
      )
    }
  }
  assert.deepEqual(
    changed,
    [],
    "what upstream exports from a file without the directive must stay callable from a server component: move hooks into <name>-client.tsx (UPSTREAM.md)"
  )
})

/** The hooks a source calls, such as `useRender` or `React.useState`. */
function hookCalls(source: string): Set<string> {
  return new Set(
    [
      ...withoutComments(source).matchAll(
        /(?<![\w$.])(?:React\.)?(use[A-Z][\w$]*)\s*(?:<[^>()]*>)?\s*\(/g
      ),
    ].map((match) => match[1]!)
  )
}

/** Hooks `ours` calls that `theirs` does not. */
function addedHooks(ours: string, theirs: string): string[] {
  const upstream = hookCalls(theirs)
  return [...hookCalls(ours)].filter((hook) => !upstream.has(hook))
}

test("addedHooks finds a hook upstream's file does not call", () => {
  const theirs = 'return useRender({ defaultTagName: "span" })'
  assert.deepEqual(addedHooks(theirs, theirs), [])
  assert.deepEqual(
    addedHooks(
      `const [open] = React.useState(false)\nconst id = useId()\n${theirs}`,
      theirs
    ),
    ["useState", "useId"]
  )
  // A comment or a property named like a hook is not a call.
  assert.deepEqual(
    addedHooks(`// useState() here\nprops.useLabel()\n${theirs}`, theirs),
    []
  )
})

test("a changed component without the directive calls no hook upstream's does not", async () => {
  const added: string[] = []
  for (const file of await patchedComponents()) {
    // The file alone: its client part is where hooks belong.
    const ours = await readOrUndefined(path.join(packageDir, file))
    const theirs = await readOrUndefined(
      path.join(treeDir, file.slice("src/".length))
    )
    if (ours === undefined || theirs === undefined) continue
    if (startsWithUseClient(theirs)) continue
    for (const hook of addedHooks(ours, theirs)) added.push(`${file}: ${hook}`)
  }
  assert.deepEqual(
    added,
    [],
    "a hook fails in a server component: move it into <name>-client.tsx (UPSTREAM.md)"
  )
})

test("startsWithUseClient reads only a leading directive", () => {
  assert.equal(startsWithUseClient('"use client"\n\nimport x from "x"'), true)
  assert.equal(startsWithUseClient('// part\n"use client"\n'), true)
  assert.equal(startsWithUseClient('import x from "x"\n"use client"\n'), false)
  assert.equal(
    startsWithUseClient(
      '// upstream has no "use client", so\nimport x from "x"'
    ),
    false
  )
  assert.equal(
    startsWithUseClient('/* "use client" */\nimport x from "x"'),
    false
  )
})

test("every client part starts with the directive", async () => {
  const missing: string[] = []
  for (const name of await readdir(path.join(packageDir, "src/components"))) {
    if (!name.endsWith("-client.tsx")) continue
    const source = await readFile(
      path.join(packageDir, "src/components", name),
      "utf8"
    )
    if (!startsWithUseClient(source)) missing.push(`src/components/${name}`)
  }
  assert.deepEqual(missing, [], 'a <name>-client.tsx starts with "use client"')
})

test("a client part exists only for a component we changed", async () => {
  const listed = await patches()
  const upstreamFiles = new Set(await filesUnder(treeDir))
  const orphans = (await readdir(path.join(packageDir, "src/components")))
    .filter((name) => name.endsWith("-client.tsx"))
    // A file upstream ships under such a name is upstream's, not a client part.
    .filter((name) => !upstreamFiles.has(`components/${name}`))
    .map((name) => `src/components/${name}`)
    .filter((file) => !listed.has(file.replace(/-client\.tsx$/, ".tsx")))
  assert.deepEqual(
    orphans,
    [],
    "a <name>-client.tsx needs <name>.tsx under Patches in UPSTREAM.md"
  )
})
