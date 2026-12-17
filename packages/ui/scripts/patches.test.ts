// Keeps the "Patches" list in UPSTREAM.md exact and guards the rule that our
// changes only add to upstream (see UPSTREAM.md). The guards on attributes,
// a11y lint, hooks and client parts also read the components we add, which
// have no upstream file (Own components, scripts/own.ts). The files upstream would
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
import { ownComponents } from "./own.ts"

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
 * an upstream ancestor selector reacts to them, by `src/` path. An entry
 * covers the file's client part too. `data-x` allows the attribute with any
 * value, `data-x=v` only with that literal, which is what a component of our
 * own must use.
 */
const ALLOWED_REACTIVE_ATTRIBUTES: Record<string, string[]> = {
  // The startIcon/endIcon wrappers (in button-client.tsx), so that upstream's
  // own icon padding (has-data-[icon=inline-start]) applies to them.
  "src/components/button.tsx": ["data-icon"],
  // A connected Field's Base UI invalid and disabled states as "true", the
  // value upstream's field-example.tsx sets by hand, so that upstream's
  // data-[invalid=true] and group-data-[disabled=true]/field rules apply.
  // data-disabled is the one the scan reports (the label's group selector);
  // data-invalid is listed with it as the same mapping.
  "src/components/field.tsx": ["data-invalid", "data-disabled"],
  // data-slot="checkbox-group": upstream's cn-field-set and cn-field-group read
  // it to tighten the gap around a group of checkboxes, as for radio-group, and
  // upstream's own dialog example sets it by hand: the meaning is upstream's.
  "src/components/checkbox-group.tsx": ["data-slot=checkbox-group"],
  // data-slot="input-group-control" on Base UI's NumberField.Input, which
  // renders its own <input> (not InputGroupInput, whose Base UI Input would
  // give the text box a connected Field's name too): upstream's cn-input-group
  // reads it for the focus ring, as on InputGroupInput. The meaning is
  // upstream's.
  "src/components/number-field.tsx": ["data-slot=input-group-control"],
  // data-icon on the trigger's calendar and chevron icons: upstream's date
  // picker example sets data-icon="inline-start" on the calendar icon so that
  // Button trims its padding beside the icon (has-data-[icon=inline-start]),
  // and inline-end is the same rule for the chevron. The meaning is upstream's.
  "src/components/date-picker.tsx": [
    "data-icon=inline-start",
    "data-icon=inline-end",
  ],
  // data-state="selected" on a selected row: upstream's cn-table-row colours
  // it (data-[state=selected]:bg-muted), and shadcn's data table guide sets
  // the same value. The meaning is upstream's.
  "src/components/data-table.tsx": ["data-state=selected"],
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
 * part of a component we changed or added that needs the client
 * (UPSTREAM.md). The guards below count it as part of `<name>.tsx`.
 */
function clientPartOf(file: string): string {
  return file.replace(/\.tsx$/, "-client.tsx")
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
 * What `group-data-…` and `peer-data-…` selectors react to, by the class an
 * element needs for them to reach it: `group/<name>`, `group`, `peer/<name>`
 * or `peer`.
 */
type Scoped = Map<string, Reactive>

/**
 * Reads `group-data-[x]/<name>`, `group-data-[x=v]`, the bracket-less
 * `group-data-x/<name>` (through BRACKETLESS_VARIANTS) and the same with
 * `peer-` (decision B10). Such a selector reaches only an element with the
 * matching class, so it is kept apart from what collectReactive reads for
 * every element. `group-has-data-[…]/<name>` is not read here: collectReactive
 * reads it with `has-data-[…]`.
 */
function collectScoped(text: string, into: Scoped = new Map()): Scoped {
  for (const match of text.matchAll(
    /(?<![\w-])(group|peer)-data-(?:\[([a-z][a-z0-9-]*)(?:=([^\]]*))?\]|([a-z][a-z0-9-]*))(?:\/([a-z0-9-]+))?/g
  )) {
    const scope = match[5] ? `${match[1]}/${match[5]}` : match[1]!
    const reactive = into.get(scope) ?? new Map()
    into.set(scope, reactive)
    if (match[2] !== undefined) {
      addReactive(reactive, match[2], match[3])
      continue
    }
    for (const [name, value] of BRACKETLESS_VARIANTS.get(match[4]!) ?? [
      [match[4]!, undefined],
    ]) {
      addReactive(reactive, name, value)
    }
  }
  return into
}

/**
 * The `group`, `group/<name>`, `peer` and `peer/<name>` classes in a source's
 * string literals. The value of an attribute other than `className`, such as
 * `role="group"` or `data-sidebar="group"`, is not a class.
 */
function scopeClasses(source: string): Set<string> {
  const code = source.replace(
    /(?<![\w-])(?!className=)[\w-]+=(?:"[^"]*"|'[^']*')/g,
    ""
  )
  const found = new Set<string>()
  for (const [, , literal] of code.matchAll(
    /(["'`])((?:(?!\1)[^\\]|\\.)*)\1/g
  )) {
    for (const token of literal!.split(/\s+/)) {
      if (/^(?:group|peer)(?:\/[a-z0-9-]+)?$/.test(token)) found.add(token)
    }
  }
  return found
}

/**
 * The scope classes a part carries: those in its own source and in the
 * lower-case top-level declarations it uses, such as the `cva` const
 * `buttonVariants` that holds `group/button`. A component it renders, such as
 * `<Button>`, is another element and is not followed.
 */
function heldScopes(source: string, parts: Map<string, string>): Set<string> {
  const held = new Set<string>()
  const seen = new Set<string>()
  const visit = (text: string) => {
    for (const scope of scopeClasses(text)) held.add(scope)
    for (const [name, other] of parts) {
      if (!/^[a-z]/.test(name) || seen.has(name)) continue
      if (!new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(text)) continue
      seen.add(name)
      visit(other)
    }
  }
  visit(source)
  return held
}

/**
 * Whether an attribute we add is one an upstream selector reacts to. That is
 * by name (Global Constraints): a literal no selector names today, such as
 * `data-size="xl"`, still adds a name upstream reacts to. The exception is
 * `slot`: every part we add carries a `data-slot`, and upstream has selectors
 * such as ButtonGroup's `*:data-slot` that react to any slot. So `slot` is
 * checked by value only: a new part's slot must not be a value an upstream
 * selector names. What a bare `[data-slot]` selector does to a new part is
 * for review (button-client.tsx's live region has no slot for that reason).
 */
function reactsTo(
  reactive: Reactive,
  name: string,
  literal: string | undefined
): boolean {
  const entry = reactive.get(name)
  if (!entry) return false
  if (name !== "slot") return true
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
  allowed: readonly string[] = [],
  scoped: Scoped = new Map()
): string[] {
  const theirParts = declarations(theirs)
  const ourParts = declarations(ours)
  const added: string[] = []
  for (const [part, source] of ourParts) {
    const left = assignments(theirParts.get(part) ?? "")
    const held = [...heldScopes(source, ourParts)]
    for (const assignment of assignments(source)) {
      const same = left.findIndex(
        (other) =>
          other.name === assignment.name && other.key === assignment.key
      )
      if (same !== -1) {
        left.splice(same, 1)
        continue
      }
      const { name, literal } = assignment
      if (
        allowed.includes(`data-${name}`) ||
        (literal !== undefined && allowed.includes(`data-${name}=${literal}`))
      ) {
        continue
      }
      if (reactsTo(reactive, name, literal)) {
        added.push(`${part}: data-${name}`)
        continue
      }
      const scope = held.find((carried) =>
        reactsTo(scoped.get(carried) ?? new Map(), name, literal)
      )
      if (scope) added.push(`${part}: data-${name} (${scope})`)
    }
  }
  return added
}

type Component = {
  /** Its path under src, such as `src/components/field.tsx`. */
  file: string
  ours: string
  /** Its client part's source, if it has one. */
  client?: string
  theirs: string
}

/**
 * The reactive attributes a component adds, each prefixed with the file it is
 * in. `<name>.tsx` is compared with upstream's file part by part. Its client
 * part is not: upstream has no such file, so none of its parts has an
 * upstream counterpart, and every reactive attribute it assigns is reported,
 * upstream's own included. An attribute an upstream selector reads is set in
 * `<name>.tsx` and passed to the client part as a prop (decision B9), so the
 * guard never has to pair a client part with an upstream part by name.
 * `allowed` is the component's allow-list, which covers its client part.
 */
function componentReactiveProblems(
  { file, ours, client, theirs }: Component,
  reactive: Reactive,
  allowed: readonly string[] = [],
  scoped: Scoped = new Map()
): string[] {
  const found = addedReactiveAttributes(
    ours,
    theirs,
    reactive,
    allowed,
    scoped
  ).map((text) => `${file}: ${text}`)
  if (client !== undefined) {
    const own = path.basename(file)
    for (const text of addedReactiveAttributes(
      client,
      "",
      reactive,
      allowed,
      scoped
    )) {
      found.push(
        `${clientPartOf(file)}: ${text} (set it in ${own} and pass it to the client part as a prop)`
      )
    }
  }
  return found
}

/** What upstream's components and its eight style files react to. */
async function reactiveAttributes(): Promise<{
  reactive: Reactive
  scoped: Scoped
}> {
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
  const scoped: Scoped = new Map()
  for (const file of files) {
    const text = await readFile(file, "utf8")
    collectReactive(text, reactive)
    collectScoped(text, scoped)
  }
  return { reactive, scoped }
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

test("an added attribute counts by name, whatever literal value it has", () => {
  // Upstream reacts to data-size=sm and data-variant=outline only.
  const reactive: Reactive = new Map([
    ...FIXTURE_REACTIVE,
    ["variant", { any: false, values: new Set(["outline"]) }],
  ])
  const ours = `${UPSTREAM_BADGE}
function BadgeLarge() {
  return <span data-slot="badge-large" data-size="xl" />
}

function BadgeBrand() {
  return <span data-slot="badge-brand" data-variant="brand" />
}
`
  assert.deepEqual(addedReactiveAttributes(ours, UPSTREAM_BADGE, reactive), [
    "BadgeLarge: data-size",
    "BadgeBrand: data-variant",
  ])
  // Upstream's part sets the attribute once; a second branch adds it again.
  const theirs = `function Field({ inset }) {
  return <div data-slot="field" data-size="md" />
}
`
  const twice = `function Field({ inset }) {
  if (inset) return <div data-slot="field" data-size="md" className="px-2" />
  return <div data-slot="field" data-size="md" />
}
`
  assert.deepEqual(addedReactiveAttributes(twice, theirs, reactive), [
    "Field: data-size",
  ])
  // With a value worked out at runtime this was already reported.
  assert.deepEqual(
    addedReactiveAttributes(
      twice.replaceAll('data-size="md"', "data-size={size}"),
      theirs.replace('data-size="md"', "data-size={size}"),
      reactive
    ),
    ["Field: data-size"]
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

test("an attribute allowed by value lets no other value through", () => {
  const ours = `${UPSTREAM_BADGE}
function BadgeExtra() {
  return (
    <div data-slot="card-footer">
      <span data-icon="inline-start" data-slot={slot} />
    </div>
  )
}
`
  assert.deepEqual(
    addedReactiveAttributes(ours, UPSTREAM_BADGE, FIXTURE_REACTIVE, [
      "data-slot=card-footer",
      "data-icon",
    ]),
    // A value worked out at runtime could be any of them.
    ["BadgeExtra: data-slot"]
  )
  assert.deepEqual(
    addedReactiveAttributes(ours, UPSTREAM_BADGE, FIXTURE_REACTIVE, [
      "data-slot=card-header",
      "data-icon",
    ]),
    ["BadgeExtra: data-slot", "BadgeExtra: data-slot"]
  )
})

test("an own component's allowed attribute names its value", async () => {
  const own = new Set(await ownComponents())
  assert.deepEqual(
    Object.entries(ALLOWED_REACTIVE_ATTRIBUTES)
      .filter(([file]) => own.has(file))
      .flatMap(([file, entries]) =>
        entries
          .filter((entry) => !/^data-[a-z0-9-]+=./.test(entry))
          .map((entry) => `${file}: ${entry}`)
      ),
    []
  )
})

const SCOPED_STYLE = [
  '"group-data-[size=sm]/card:px-3 group-data-vertical/tabs:flex-col"',
  '"peer-data-[state=open]:rotate-90 peer-data-[size=lg]/menu-button:top-2"',
  '"group-data-[collapsible=icon]:hidden"',
  '"group-has-data-[slot=card-footer]/card:pb-0"',
].join("\n")

const UPSTREAM_CARD = `const cardVariants = cva("cn-card group/card flex flex-col")

function Card({ className, ...props }) {
  return <div data-slot="card" className={cn(cardVariants(), className)} {...props} />
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn("cn-card-content", className)} {...props} />
}
`

test("a group or peer selector counts on the part that carries its class", () => {
  const scoped = collectScoped(SCOPED_STYLE)
  const added = (ours: string, theirs = UPSTREAM_CARD) =>
    addedReactiveAttributes(ours, theirs, new Map(), [], scoped)
  // (a) group-data-[size=sm]/card, and Card carries group/card through the
  // cva const it calls.
  assert.deepEqual(
    added(
      UPSTREAM_CARD.replace(
        'data-slot="card"',
        'data-slot="card" data-size={size}'
      )
    ),
    ["Card: data-size (group/card)"]
  )
  // The same attribute on a part without group/card is not reached.
  assert.deepEqual(
    added(
      UPSTREAM_CARD.replace(
        'data-slot="card-content"',
        'data-slot="card-content" data-size={size}'
      )
    ),
    []
  )
  // (b) the bracket-less group-data-vertical/tabs is data-orientation.
  const tabs = `function Tabs({ orientation, ...props }) {
  return <div data-slot="tabs" className="cn-tabs group/tabs flex" {...props} />
}
`
  assert.deepEqual(
    added(
      tabs.replace(
        'data-slot="tabs"',
        'data-slot="tabs" data-orientation={orientation}'
      ),
      tabs
    ),
    ["Tabs: data-orientation (group/tabs)"]
  )
  // (c) peer-data-[state=open] reaches a part with `peer`, and
  // peer-data-[size=lg]/menu-button one with `peer/menu-button` only.
  const peers = `function Box(props) {
  return <span data-slot="box" className="peer size-4" {...props} />
}

function MenuButton(props) {
  return <button data-slot="menu-button" className="peer/menu-button flex" {...props} />
}

function Other(props) {
  return <button data-slot="other" className="peer/other flex" {...props} />
}
`
  assert.deepEqual(
    added(
      peers
        .replace('data-slot="box"', 'data-slot="box" data-state={state}')
        .replace(
          'data-slot="menu-button"',
          'data-slot="menu-button" data-size={size}'
        )
        .replace('data-slot="other"', 'data-slot="other" data-size={size}'),
      peers
    ),
    ["Box: data-state (peer)", "MenuButton: data-size (peer/menu-button)"]
  )
  // An unnamed group-data-[…] reaches a part with the class `group`, and
  // role="group" is not that class.
  const sidebar = `function Sidebar(props) {
  return <div data-slot="sidebar" className="group peer hidden" {...props} />
}

function SidebarGroup(props) {
  return <div data-slot="sidebar-group" role="group" data-sidebar="group" {...props} />
}
`
  assert.deepEqual(
    added(
      sidebar.replaceAll(
        /data-slot="(sidebar(?:-group)?)"/g,
        'data-slot="$1" data-collapsible={collapsible}'
      ),
      sidebar
    ),
    ["Sidebar: data-collapsible (group)"]
  )
  // group-has-data-[…]/<name> is read with has-data-[…], for every element.
  assert.equal(scoped.get("group/card")?.has("slot") ?? false, false)
  assert.deepEqual(
    [...(collectReactive(SCOPED_STYLE).get("slot")?.values ?? [])],
    ["card-footer"]
  )
})

const UPSTREAM_FIELD = `function Field({ orientation = "vertical", ...props }) {
  return <div role="group" data-slot="field" data-orientation={orientation} {...props} />
}
`

test("an attribute upstream reacts to is set in <name>.tsx, not in its client part", () => {
  const file = "src/components/field.tsx"
  // The client part sets upstream's own attribute: whatever its name, the
  // client part has no upstream counterpart, so the guard cannot compare it.
  for (const name of ["FieldClient", "Field"]) {
    assert.deepEqual(
      componentReactiveProblems(
        {
          file,
          ours: `import { ${name} } from "./field-client"\nexport { ${name} as Field }\n`,
          client: `"use client"
export function ${name}({ orientation = "vertical", ...props }) {
  const ref = useRef(null)
  return <div ref={ref} role="group" data-slot="field" data-orientation={orientation} {...props} />
}
`,
          theirs: UPSTREAM_FIELD,
        },
        FIXTURE_REACTIVE
      ),
      [
        `src/components/field-client.tsx: ${name}: data-orientation (set it in field.tsx and pass it to the client part as a prop)`,
      ],
      name
    )
  }
  // <name>.tsx sets upstream's attribute as upstream does and passes it on.
  assert.deepEqual(
    componentReactiveProblems(
      {
        file,
        ours: `import { FieldClient } from "./field-client"
function Field({ orientation = "vertical", ...props }) {
  return <FieldClient role="group" data-slot="field" data-orientation={orientation} {...props} />
}
`,
        client: `"use client"
export function FieldClient(props) {
  const ref = useRef(null)
  return <div ref={ref} {...props} />
}
`,
        theirs: UPSTREAM_FIELD,
      },
      FIXTURE_REACTIVE
    ),
    []
  )
})

type GuardedComponent = Component & {
  /** Whether it is one of ours with no upstream file (Own components). */
  own: boolean
}

/**
 * The components the guards below read: those under Patches, compared with
 * upstream's file, and our own (every file in src/components that upstream
 * has no file for, listed or not), compared with nothing, so that every
 * attribute and hook in them counts as added.
 */
async function guardedComponents(): Promise<GuardedComponent[]> {
  const found: GuardedComponent[] = []
  for (const file of await patchedComponents()) {
    found.push({
      file,
      ours: (await readOrUndefined(path.join(packageDir, file))) ?? "",
      client: await readOrUndefined(path.join(packageDir, clientPartOf(file))),
      theirs:
        (await readOrUndefined(
          path.join(treeDir, file.slice("src/".length))
        )) ?? "",
      own: false,
    })
  }
  for (const file of await ownComponents()) {
    found.push({
      file,
      ours: await readFile(path.join(packageDir, file), "utf8"),
      client: await readOrUndefined(path.join(packageDir, clientPartOf(file))),
      theirs: "",
      own: true,
    })
  }
  return found
}

test("guardedComponents reads the patched components against upstream's file", async () => {
  const guarded = await guardedComponents()
  const button = guarded.find(
    (component) => component.file === "src/components/button.tsx"
  )
  assert.ok(button, "button.tsx is guarded")
  assert.equal(button.own, false)
  assert.notEqual(button.theirs, "", "upstream's button.tsx is read")
  assert.ok(button.client, "button-client.tsx is read with it")
  assert.deepEqual(
    sorted(
      guarded
        .filter((component) => !component.own)
        .map((component) => component.file)
    ),
    sorted(await patchedComponents())
  )
})

test("guardedComponents reads our own components against an empty file", async () => {
  const guarded = await guardedComponents()
  const timeline = guarded.find(
    (component) => component.file === "src/components/timeline.tsx"
  )
  assert.ok(timeline, "timeline.tsx is guarded")
  assert.equal(timeline.own, true)
  assert.equal(timeline.theirs, "")
  assert.notEqual(timeline.ours, "")
  assert.equal(timeline.client, undefined)
  // A component of ours with a client part reads it with the component, and
  // its own file has no directive.
  const fileUpload = guarded.find(
    (component) => component.file === "src/components/file-upload.tsx"
  )
  assert.ok(fileUpload, "file-upload.tsx is guarded")
  assert.equal(fileUpload.own, true)
  assert.equal(fileUpload.theirs, "")
  assert.ok(fileUpload.client, "file-upload-client.tsx is read with it")
  assert.ok(
    startsWithUseClient(fileUpload.client),
    "the client part's directive"
  )
  assert.equal(startsWithUseClient(fileUpload.ours), false)
  assert.deepEqual(
    sorted(
      guarded
        .filter((component) => component.own)
        .map((component) => component.file)
    ),
    sorted(await ownComponents())
  )
})

test("we add no attribute that an upstream ancestor selector reacts to", async () => {
  const { reactive, scoped } = await reactiveAttributes()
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
  for (const [scope, name, value] of [
    ["group/card", "size", "sm"],
    ["group/tabs", "orientation", "vertical"],
    ["group/alert-dialog-content", "size", "default"],
    ["group", "collapsible", "icon"],
    ["peer/menu-button", "size", "lg"],
    ["peer", "variant", "inset"],
  ] as const) {
    assert.ok(
      scoped.get(scope)?.get(name)?.values.has(value),
      `the scan found ${scope}: data-${name}=${value}`
    )
  }
  const added: string[] = []
  for (const component of await guardedComponents()) {
    added.push(
      ...componentReactiveProblems(
        component,
        reactive,
        ALLOWED_REACTIVE_ATTRIBUTES[component.file],
        scoped
      )
    )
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

test("components we changed or added are linted for a11y", async () => {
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
  for (const { file, client } of await guardedComponents()) {
    const own = lintingOverrides.filter((override) =>
      override.files.includes(`packages/ui/${file}`)
    )
    if (own.length === 0) {
      missing.push(file)
      continue
    }
    // A client part is linted with its component, in the same override.
    const clientFile = clientPartOf(file)
    if (
      client !== undefined &&
      !own.some((override) =>
        override.files.includes(`packages/ui/${clientFile}`)
      )
    ) {
      missing.push(clientFile)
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

/**
 * The index just after the type arguments that open at `open` (a `<`),
 * counting angle brackets so that they nest to any depth, or -1 if they never
 * close. The `>` of an arrow (`() => void`) is not a bracket.
 */
function afterTypeArguments(code: string, open: number): number {
  let depth = 0
  for (let index = open; index < code.length; index++) {
    if (code[index] === "<") depth++
    else if (code[index] === ">" && code[index - 1] !== "=" && --depth === 0) {
      return index + 1
    }
  }
  return -1
}

/**
 * The names a source's imports bind, and among them those that are React
 * itself (its default or namespace import). Base UI's namespace objects are
 * named imports (`Toast as ToastPrimitive`), so every binding counts.
 */
function importedNames(code: string) {
  const all = new Set<string>()
  const react = new Set(["React"])
  for (const [, clause, from] of code.matchAll(
    /^\s*import\s+(?!type\s)([^"';]+?)\s+from\s*["']([^"']+)["']/gm
  )) {
    const outside = clause!.replace(/\{[^}]*\}/, "")
    for (const [, name] of outside.matchAll(
      /(?:\*\s*as\s+)?([A-Za-z_$][\w$]*)/g
    )) {
      all.add(name!)
      if (from === "react") react.add(name!)
    }
    for (const entry of /\{([^}]*)\}/.exec(clause!)?.[1]?.split(",") ?? []) {
      const name = entry.trim().split(/\s+/).at(-1)
      if (name && !entry.trim().startsWith("type ")) all.add(name)
    }
  }
  return { all, react }
}

/**
 * The hooks a source calls, such as `useRender`, `React.useState` or
 * `useState<Set<string>>`, by name without the qualifier. A qualified call
 * counts when the qualifier is React or an imported name, so that
 * `props.useLabel()` does not. React 19's `use` counts bare or on React.
 */
function hookCalls(source: string): Set<string> {
  const code = withoutComments(source)
  const { all, react } = importedNames(code)
  const found = new Set<string>()
  for (const match of code.matchAll(
    /(?<![\w$.])(?:([A-Za-z_$][\w$]*)\.)?(use(?:[A-Z][\w$]*)?)(?![\w$])(\s*)/g
  )) {
    const [text, qualifier, name, space] = match
    if (qualifier !== undefined) {
      if (!react.has(qualifier) && (name === "use" || !all.has(qualifier))) {
        continue
      }
    } else if (name === "use" && space !== "") {
      // "how to use (…)" in a text is not a call.
      continue
    }
    let index = match.index + text.length
    if (code[index] === "<") {
      index = afterTypeArguments(code, index)
      if (index === -1) continue
      while (/\s/.test(code[index] ?? "")) index++
    }
    if (code[index] === "(") found.add(name!)
  }
  return found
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

test("addedHooks sees a hook whose type arguments nest", () => {
  const theirs = 'return useRender({ defaultTagName: "span" })'
  assert.deepEqual(
    addedHooks(
      [
        "const [seen] = useState<Set<string>>(new Set())",
        "const map = React.useRef<Map<string, Array<number>>>(null)",
        "const onDone = useRef<() => void>(null)",
        "const box = useMemo<{ a: Set<string>; b: number }>(() => x, [])",
        theirs,
      ].join("\n"),
      theirs
    ),
    ["useState", "useRef", "useMemo"]
  )
  // A comparison with a hook-like name is not a call.
  assert.deepEqual(
    addedHooks(`if (useCount < limit) run()\n${theirs}`, theirs),
    []
  )
})

test("addedHooks sees a hook called through an imported binding", () => {
  const theirs = 'return useRender({ defaultTagName: "span" })'
  const ours = (imports: string, call: string) =>
    addedHooks(`${imports}\n${call}\n${theirs}`, theirs)
  assert.deepEqual(
    ours('import * as R from "react"', "const [open] = R.useState(false)"),
    ["useState"]
  )
  assert.deepEqual(
    ours('import * as R from "react"', "const ref = R.useRef<Set<string>>(a)"),
    ["useRef"]
  )
  assert.deepEqual(
    ours('import * as FieldPrimitive from "x"', "FieldPrimitive.useX()"),
    ["useX"]
  )
  // Base UI's namespace objects are named imports.
  assert.deepEqual(
    ours(
      'import { Toast as ToastPrimitive, type ToastObject } from "x"',
      "const { toasts } = ToastPrimitive.useToastManager()"
    ),
    ["useToastManager"]
  )
  assert.deepEqual(ours('import Store, { a } from "x"', "Store.useStore()"), [
    "useStore",
  ])
  // A property of a value that is not imported is not a call of a hook.
  assert.deepEqual(
    ours('import * as R from "react"', "props.useLabel()\na.R.useState()"),
    []
  )
})

test("addedHooks sees React 19's use", () => {
  const theirs = 'return useRender({ defaultTagName: "span" })'
  const ours = (imports: string, call: string) =>
    addedHooks(`${imports}\n${call}\n${theirs}`, theirs)
  assert.deepEqual(ours('import { use } from "react"', "use(Context)"), ["use"])
  assert.deepEqual(ours("", "const value = React.use(Context)"), ["use"])
  assert.deepEqual(ours("", "const value = use<string>(promise)"), ["use"])
  assert.deepEqual(
    ours('import * as R from "react"', "const value = R.use(Context)"),
    ["use"]
  )
  // `use` on anything but React, and a word in a text, are not React's.
  assert.deepEqual(
    ours(
      'import { plugins } from "x"',
      'plugins.use(y)\nprops.use(z)\nconst text = "how to use (or not)"\nuser(1)'
    ),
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

test("an own component without the directive calls no hook", async () => {
  const added: string[] = []
  for (const { file, ours, own } of await guardedComponents()) {
    if (!own || startsWithUseClient(ours)) continue
    for (const hook of addedHooks(ours, "")) added.push(`${file}: ${hook}`)
  }
  assert.deepEqual(
    added,
    [],
    'a hook fails in a server component: start the file with "use client" (decision M4)'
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

test("a client part exists only for a component we changed or added", async () => {
  const listed = new Set(
    (await guardedComponents()).map((component) => component.file)
  )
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
    "a <name>-client.tsx needs <name>.tsx under Patches or Own components in UPSTREAM.md"
  )
})
