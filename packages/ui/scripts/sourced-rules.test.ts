// Ties every `cn-*` rule of our own components (UPSTREAM.md, "Own components")
// to one upstream rule of the same style. They have no upstream file to be
// compared with, so this is what keeps their look upstream's in all 8 styles,
// also after upstream changes a rule we copied from.
import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { transformDirection } from "shadcn/utils"

import { ownSources, type OwnSource } from "./own.ts"
import {
  CLI_NAMES,
  loadStyleMap,
  loadUpstreamStyleMap,
  STYLES,
} from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

/**
 * `ours` holds the classes of upstream's `from` in the same style: the ones
 * that start with a prefix of `take`, or all of them without it. A prefix is
 * matched against the whole class, variants included, so "text-" does not take
 * `group-data-[size=sm]/card:text-sm`. `drop` and `add` are the only other
 * differences allowed, and `why` says why.
 *
 * `fromOurs` copies our own rule `from` of the same style instead of
 * upstream's, and needs `why`. `renameSlots` turns an upstream slot a copied
 * class reads (`data-[slot=combobox-chip]`) into ours. `logical` hands the
 * classes to the CLI's rtl transform, as an install with `rtl` would (M12),
 * so `-ml-1` is copied as `-ms-1` in every style that has it. The steps run
 * in that order: source, take, drop, renameSlots, logical, add.
 */
type SourcedRule = {
  ours: string
  from: string
  take?: readonly string[]
  drop?: readonly string[]
  add?: readonly string[]
  logical?: true
  renameSlots?: Readonly<Record<string, string>>
  fromOurs?: true
  why?: string
}

/** One row per `cn-*` name of our own components. */
const SOURCED_RULES: SourcedRule[] = [
  {
    ours: "cn-page-header-title",
    from: "cn-card-title",
    take: ["font-", "tracking-", "uppercase"],
  },
  { ours: "cn-page-header-description", from: "cn-card-description" },
  { ours: "cn-description-list", from: "cn-item", take: ["text-"] },
  {
    ours: "cn-description-list-details",
    from: "cn-item-title",
    take: ["font-"],
  },
  { ours: "cn-timeline", from: "cn-trace-line", take: ["text-"] },
  {
    ours: "cn-timeline-title",
    from: "cn-item-title",
    take: ["font-", "leading-", "uppercase"],
  },
  { ours: "cn-checkbox-group", from: "cn-radio-group" },
  {
    ours: "cn-tag-input",
    from: "cn-combobox-chips",
    logical: true,
    renameSlots: { "combobox-chip": "tag-input-tag" },
  },
  {
    ours: "cn-tag-input-tag",
    from: "cn-combobox-chip",
    logical: true,
    renameSlots: { "combobox-chip-remove": "tag-input-remove" },
  },
  {
    ours: "cn-tag-input-remove",
    from: "cn-combobox-chip-remove",
    logical: true,
  },
  {
    ours: "cn-tag-input-size-lg",
    from: "cn-combobox-chips-size-lg",
    fromOurs: true,
    why: "lg is as high as Combobox chips at lg (B2), a rule of ours",
  },
  { ours: "cn-file-upload", from: "cn-empty" },
  { ours: "cn-stepper", from: "cn-trace-line", take: ["text-"] },
  {
    ours: "cn-stepper-title",
    from: "cn-item-title",
    take: ["font-", "leading-", "uppercase"],
  },
  {
    ours: "cn-stepper-description",
    from: "cn-item-description",
    take: ["text-"],
    drop: ["text-left"],
    add: ["text-start"],
    why: "our own components are logical (M12)",
  },
  { ours: "cn-data-table-frame", from: "cn-item", take: ["rounded-"] },
  { ours: "cn-kanban-column", from: "cn-card", take: ["rounded-", "ring-"] },
  {
    ours: "cn-kanban-column-title",
    from: "cn-card-title",
    take: ["font-", "tracking-", "uppercase"],
  },
  { ours: "cn-kanban-column-empty", from: "cn-item", take: ["rounded-"] },
  { ours: "cn-kanban-card", from: "cn-item", take: ["rounded-", "text-"] },
  { ours: "cn-kanban-card-handle-icon", from: "cn-resizable-handle-icon" },
  { ours: "cn-gantt", from: "cn-item", take: ["rounded-"] },
  { ours: "cn-gantt-bar", from: "cn-button", take: ["rounded-"] },
]

/**
 * The `cn-*` names of upstream's that our own components use on purpose, by
 * component file (an entry covers its client part), each with its reason.
 */
const BORROWED_NAMES: Record<string, Record<string, string>> = {
  "src/components/number-field.tsx": {
    "cn-input":
      "its own <input> carries Input's classes (own.test.ts keeps the copy equal)",
    "cn-input-group-input":
      "its own <input> carries InputGroupInput's classes (own.test.ts keeps the copy equal)",
  },
}

function classSet(classes: string | undefined): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return (classes ?? "").split(/\s+/).filter(Boolean).sort()
}

/** The classes a row copies from, in one style: ours or upstream's. */
function sourceClasses(
  rule: SourcedRule,
  ours: Record<string, string>,
  upstream: Record<string, string>
): string[] {
  return classSet((rule.fromOurs ? ours : upstream)[rule.from])
}

function taken(rule: SourcedRule, source: string[]): string[] {
  const { take } = rule
  return source.filter(
    (c) => !take || take.some((prefix) => c.startsWith(prefix))
  )
}

/** `classes` as the CLI's rtl transform writes them for `style`. */
async function logicalClasses(
  classes: string[],
  style: string
): Promise<string[]> {
  const converted = await transformDirection(
    `cva(${JSON.stringify(classes.join(" "))})`,
    true,
    { style: `base-${style}` }
  )
  const literal = /^cva\(("(?:[^"\\]|\\.)*")\)$/.exec(converted.trim())
  if (!literal) throw new Error(`The rtl transform wrote ${converted}`)
  return classSet(JSON.parse(literal[1]!) as string)
}

/** How our rules differ from what their rows take from their sources. */
async function sourcedRuleProblems(
  style: string,
  ours: Record<string, string>,
  upstream: Record<string, string>,
  rules: readonly SourcedRule[] = SOURCED_RULES
): Promise<string[]> {
  const problems = await Promise.all(
    rules.map(async (rule) => {
      const { ours: name, from, drop = [], add = [], why } = rule
      const unexplained = [
        ...(drop.length > 0 || add.length > 0
          ? [`${name}: drop or add needs why`]
          : []),
        ...(rule.fromOurs ? [`${name}: fromOurs needs why`] : []),
      ]
      if (!why?.trim() && unexplained.length > 0) return unexplained
      const source = sourceClasses(rule, ours, upstream)
      if (source.length === 0) {
        return [
          `${style}: ${rule.fromOurs ? "our rules have" : "upstream has"} no ${from}`,
        ]
      }
      let copied = taken(rule, source).filter((c) => !drop.includes(c))
      for (const [slot, renamed] of Object.entries(rule.renameSlots ?? {})) {
        copied = copied.map((c) =>
          c.split(`slot=${slot}]`).join(`slot=${renamed}]`)
        )
      }
      if (rule.logical) copied = await logicalClasses(copied, style)
      const want = classSet([...copied, ...add].join(" "))
      const have = classSet(ours[name])
      return [
        ...want.filter((c) => !have.includes(c)).map((c) => `missing ${c}`),
        ...have.filter((c) => !want.includes(c)).map((c) => `extra ${c}`),
      ].map((text) => `${style}: ${name}: ${text}`)
    })
  )
  return problems.flat()
}

/**
 * The prefixes of `take` and the classes of `drop` that match nothing in any
 * of the styles' sources: a row that names them copies what it says it does
 * not. `drop` is matched against the classes `take` leaves, and a
 * `renameSlots` key against the classes that remain.
 */
function filterProblems(
  styles: { ours: Record<string, string>; upstream: Record<string, string> }[],
  rules: readonly SourcedRule[] = SOURCED_RULES
): string[] {
  return rules.flatMap((rule) => {
    const sources = styles.map(({ ours, upstream }) =>
      sourceClasses(rule, ours, upstream)
    )
    const left = sources.flatMap((source) => taken(rule, source))
    return [
      ...(rule.take ?? [])
        .filter(
          (prefix) =>
            !sources.some((source) => source.some((c) => c.startsWith(prefix)))
        )
        .map(
          (prefix) =>
            `${rule.ours}: take ${prefix} matches nothing in any style`
        ),
      ...(rule.drop ?? [])
        .filter((c) => !left.includes(c))
        .map((c) => `${rule.ours}: drop ${c} matches nothing in any style`),
      ...Object.keys(rule.renameSlots ?? {})
        .filter(
          (slot) =>
            !left.some(
              (c) =>
                !(rule.drop ?? []).includes(c) && c.includes(`slot=${slot}]`)
            )
        )
        .map(
          (slot) =>
            `${rule.ours}: renameSlots ${slot} renames nothing in any style`
        ),
    ]
  })
}

function namesIn(sources: string[]): Set<string> {
  return new Set(
    sources.flatMap((source) =>
      [...source.matchAll(/(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*/g)].map(
        (match) => match[0]
      )
    )
  )
}

/**
 * The `cn-*` names of our own components' sources that no upstream source
 * uses and the shadcn CLI does not resolve itself: the names we style.
 */
function ownStyleNames(sources: string[], upstreamSources: string[]): string[] {
  const upstream = namesIn(upstreamSources)
  const names = [...namesIn(sources)].filter(
    (name) => !upstream.has(name) && !CLI_NAMES.has(name)
  )
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return names.sort()
}

/** Names that do not have exactly one row. */
function unsourcedNames(
  names: string[],
  rules: readonly SourcedRule[] = SOURCED_RULES
): string[] {
  return names.flatMap((name) => {
    const rows = rules.filter((rule) => rule.ours === name).length
    return rows === 1 ? [] : [`${name}: ${rows} source rows`]
  })
}

/**
 * The `cn-*` names in our own components and their client parts that the CLI
 * does not resolve, no row sources and `borrowed` does not list for their
 * component, and the entries of `borrowed` that nothing needs. Unlike
 * `ownStyleNames` this does not pass a name because upstream uses it.
 */
function unaccountedNames(
  components: OwnSource[],
  rules: readonly SourcedRule[],
  borrowed: Record<string, Record<string, string>>
): string[] {
  const problems: string[] = []
  const used = new Set<string>()
  for (const { file, parts } of components) {
    for (const part of parts) {
      for (const name of namesIn([part.source])) {
        if (CLI_NAMES.has(name) || rules.some((rule) => rule.ours === name)) {
          continue
        }
        if (borrowed[file]?.[name] === undefined) {
          problems.push(
            `${part.file}: ${name} has no source row and is not allowed`
          )
          continue
        }
        used.add(`${file} ${name}`)
      }
    }
  }
  for (const [file, names] of Object.entries(borrowed)) {
    for (const [name, reason] of Object.entries(names)) {
      if (!used.has(`${file} ${name}`)) {
        problems.push(`${file}: ${name} is allowed but not used`)
      } else if (!reason.trim()) {
        problems.push(`${file}: ${name} is allowed without a reason`)
      }
    }
  }
  return problems
}

/** Rows for a name that no component of ours uses. */
function unusedRows(
  names: string[],
  rules: readonly SourcedRule[] = SOURCED_RULES
): string[] {
  return rules.map((rule) => rule.ours).filter((name) => !names.includes(name))
}

/**
 * Rows whose rule holds the same classes in every style: those need no name
 * and belong in the component as plain classes.
 */
function plainRows(
  maps: Record<string, string>[],
  rules: readonly SourcedRule[] = SOURCED_RULES
): string[] {
  return rules
    .map((rule) => rule.ours)
    .filter(
      (name) =>
        new Set(maps.map((map) => classSet(map[name]).join(" "))).size === 1
    )
}

test("unaccountedNames reports a name of no CLI, row or allow-list", () => {
  const component: OwnSource = {
    file: "src/components/x.tsx",
    name: "x",
    parts: [
      {
        file: "src/components/x.tsx",
        source: `<div className="cn-x cn-font-heading cn-input" />`,
      },
      {
        file: "src/components/x-client.tsx",
        source: `<div className="cn-card-title" />`,
      },
    ],
  }
  const rules = [{ ours: "cn-x", from: "cn-card-title" }]
  assert.deepEqual(unaccountedNames([component], rules, {}), [
    "src/components/x.tsx: cn-input has no source row and is not allowed",
    "src/components/x-client.tsx: cn-card-title has no source row and is not allowed",
  ])
  assert.deepEqual(
    unaccountedNames([component], rules, {
      "src/components/x.tsx": {
        "cn-input": "because",
        "cn-card-title": "because",
      },
    }),
    []
  )
  assert.deepEqual(
    unaccountedNames([component], rules, {
      "src/components/x.tsx": {
        "cn-input": "",
        "cn-card-title": "because",
        "cn-badge": "because",
      },
    }),
    [
      "src/components/x.tsx: cn-input is allowed without a reason",
      "src/components/x.tsx: cn-badge is allowed but not used",
    ]
  )
})

const DESCRIPTION: SourcedRule = {
  ours: "cn-x",
  from: "cn-card-description",
  take: ["text-"],
  drop: ["text-left"],
  add: ["text-start"],
  why: "own components are logical",
}

const UPSTREAM_DESCRIPTION = {
  "cn-card-description":
    "text-muted-foreground text-sm text-left group-data-[size=sm]/card:text-xs",
}

function fixtureProblems(
  classes: string,
  rule = DESCRIPTION
): Promise<string[]> {
  return sourcedRuleProblems("s", { "cn-x": classes }, UPSTREAM_DESCRIPTION, [
    rule,
  ])
}

test("sourcedRuleProblems accepts the taken classes with drop and add", async () => {
  assert.deepEqual(
    await fixtureProblems("text-sm text-start text-muted-foreground"),
    []
  )
})

test("sourcedRuleProblems reports a missing and an extra class", async () => {
  assert.deepEqual(await fixtureProblems("text-sm text-start"), [
    "s: cn-x: missing text-muted-foreground",
  ])
  // `take` matches the whole class, so a variant's class is not taken.
  assert.deepEqual(
    await fixtureProblems(
      "text-sm text-start text-muted-foreground group-data-[size=sm]/card:text-xs"
    ),
    ["s: cn-x: extra group-data-[size=sm]/card:text-xs"]
  )
})

test("sourcedRuleProblems takes the whole rule without take", async () => {
  assert.deepEqual(
    await fixtureProblems("text-sm text-muted-foreground", {
      ours: "cn-x",
      from: "cn-card-description",
    }),
    [
      "s: cn-x: missing group-data-[size=sm]/card:text-xs",
      "s: cn-x: missing text-left",
    ]
  )
})

test("sourcedRuleProblems requires why for drop or add", async () => {
  const { why: _, ...silent } = DESCRIPTION
  assert.deepEqual(
    await fixtureProblems("text-sm text-start text-muted-foreground", silent),
    ["cn-x: drop or add needs why"]
  )
})

test("sourcedRuleProblems reports a source upstream does not have", async () => {
  assert.deepEqual(
    await sourcedRuleProblems("s", { "cn-x": "text-sm" }, {}, [DESCRIPTION]),
    ["s: upstream has no cn-card-description"]
  )
})

const CHIPS = {
  "cn-combobox-chips":
    "flex pr-0.5 has-data-[slot=combobox-chip]:px-1 has-data-[slot=combobox-chip-remove]:pr-0",
  "cn-combobox-chip-remove": "-ml-1 opacity-50 hover:opacity-100",
}

test("sourcedRuleProblems copies a logical row through the CLI's rtl transform", async () => {
  const rule: SourcedRule = {
    ours: "cn-x-remove",
    from: "cn-combobox-chip-remove",
    logical: true,
  }
  assert.deepEqual(
    await sourcedRuleProblems(
      "nova",
      { "cn-x-remove": "-ms-1 opacity-50 hover:opacity-100" },
      CHIPS,
      [rule]
    ),
    []
  )
  assert.deepEqual(
    await sourcedRuleProblems(
      "nova",
      { "cn-x-remove": "-ml-1 opacity-50 hover:opacity-100" },
      CHIPS,
      [rule]
    ),
    ["nova: cn-x-remove: missing -ms-1", "nova: cn-x-remove: extra -ml-1"]
  )
})

test("sourcedRuleProblems renames upstream's slots in the copied classes", async () => {
  const rule: SourcedRule = {
    ours: "cn-x",
    from: "cn-combobox-chips",
    renameSlots: {
      "combobox-chip": "x-tag",
      "combobox-chip-remove": "x-remove",
    },
    logical: true,
  }
  assert.deepEqual(
    await sourcedRuleProblems(
      "nova",
      {
        "cn-x":
          "flex pe-0.5 has-data-[slot=x-tag]:px-1 has-data-[slot=x-remove]:pe-0",
      },
      CHIPS,
      [rule]
    ),
    []
  )
  assert.deepEqual(
    await sourcedRuleProblems(
      "nova",
      {
        "cn-x":
          "flex pe-0.5 has-data-[slot=combobox-chip]:px-1 has-data-[slot=x-remove]:pe-0",
      },
      CHIPS,
      [rule]
    ),
    [
      "nova: cn-x: missing has-data-[slot=x-tag]:px-1",
      "nova: cn-x: extra has-data-[slot=combobox-chip]:px-1",
    ]
  )
})

test("sourcedRuleProblems copies a fromOurs row from our own rule, with why", async () => {
  const rule: SourcedRule = {
    ours: "cn-x",
    from: "cn-combobox-chips-size-lg",
    fromOurs: true,
    why: "our combobox's size rule",
  }
  const ours = { "cn-combobox-chips-size-lg": "min-h-9", "cn-x": "min-h-9" }
  assert.deepEqual(await sourcedRuleProblems("s", ours, {}, [rule]), [])
  assert.deepEqual(
    await sourcedRuleProblems("s", { ...ours, "cn-x": "min-h-8" }, {}, [rule]),
    ["s: cn-x: missing min-h-9", "s: cn-x: extra min-h-8"]
  )
  // Upstream's rule of the same name is not read.
  assert.deepEqual(
    await sourcedRuleProblems(
      "s",
      { "cn-x": "min-h-9" },
      { "cn-combobox-chips-size-lg": "min-h-9" },
      [rule]
    ),
    ["s: our rules have no cn-combobox-chips-size-lg"]
  )
  const { why: _, ...silent } = rule
  assert.deepEqual(await sourcedRuleProblems("s", ours, {}, [silent]), [
    "cn-x: fromOurs needs why",
  ])
})

test("filterProblems reports a take or drop that matches nothing in any style", () => {
  const rule: SourcedRule = {
    ours: "cn-x",
    from: "cn-card-description",
    take: ["text-", "tracking-", "uppercase"],
    drop: ["text-left", "text-right"],
    why: "own components are logical",
  }
  const styles = [
    { ours: {}, upstream: UPSTREAM_DESCRIPTION },
    {
      ours: {},
      upstream: { "cn-card-description": "text-sm uppercase text-right" },
    },
  ]
  // `uppercase` and `text-right` match in the second style only: not reported.
  assert.deepEqual(filterProblems(styles, [rule]), [
    "cn-x: take tracking- matches nothing in any style",
  ])
  // `drop` is matched against the taken classes, and `fromOurs` against ours.
  assert.deepEqual(
    filterProblems(
      [{ ours: { "cn-y": "text-left font-medium" }, upstream: {} }],
      [
        {
          ours: "cn-x",
          from: "cn-y",
          fromOurs: true,
          take: ["text-"],
          drop: ["font-medium"],
          why: "because",
        },
      ]
    ),
    ["cn-x: drop font-medium matches nothing in any style"]
  )
})

test("filterProblems reports a renameSlots key that renames nothing", () => {
  const rule: SourcedRule = {
    ours: "cn-x",
    from: "cn-y",
    renameSlots: { "combobox-chip": "x-tag", "combobox-gone": "x-gone" },
  }
  const upstream = { "cn-y": "*:data-[slot=combobox-chip]:px-1 p-2" }
  assert.deepEqual(filterProblems([{ ours: {}, upstream }], [rule]), [
    "cn-x: renameSlots combobox-gone renames nothing in any style",
  ])
  // A key that renames in one style only is not reported.
  assert.deepEqual(
    filterProblems(
      [
        { ours: {}, upstream: { "cn-y": "p-2" } },
        {
          ours: {},
          upstream: {
            "cn-y":
              "*:data-[slot=combobox-chip]:px-1 *:data-[slot=combobox-gone]:p-1",
          },
        },
      ],
      [rule]
    ),
    []
  )
})

test("ownStyleNames leaves out upstream's and the CLI's names", () => {
  assert.deepEqual(
    ownStyleNames(
      [
        `import { cn } from "cn"
        <div className="cn-x-title cn-font-heading cn-input" />`,
        `cva("cn-x cn-x-title")`,
      ],
      [`<input className="cn-input" />`]
    ),
    ["cn-x", "cn-x-title"]
  )
})

test("unsourcedNames reports a name without exactly one row", () => {
  assert.deepEqual(unsourcedNames(["cn-x", "cn-y"], [DESCRIPTION]), [
    "cn-y: 0 source rows",
  ])
  assert.deepEqual(unsourcedNames(["cn-x"], [DESCRIPTION, DESCRIPTION]), [
    "cn-x: 2 source rows",
  ])
})

test("unusedRows reports a row no component uses", () => {
  assert.deepEqual(unusedRows(["cn-x"], [DESCRIPTION]), [])
  assert.deepEqual(unusedRows(["cn-y"], [DESCRIPTION]), ["cn-x"])
})

test("plainRows reports a rule that is the same in every style", () => {
  assert.deepEqual(
    plainRows(
      [{ "cn-x": "text-sm font-medium" }, { "cn-x": "font-medium text-sm" }],
      [DESCRIPTION]
    ),
    ["cn-x"]
  )
  assert.deepEqual(
    plainRows([{ "cn-x": "text-sm" }, { "cn-x": "text-xs" }], [DESCRIPTION]),
    []
  )
})

function read(file: string): Promise<string> {
  return readFile(path.join(packageDir, file), "utf8")
}

/** The `cn-*` names we style in our own components and their client parts. */
async function ourNames(): Promise<string[]> {
  const files = (await ownSources()).flatMap(({ parts }) => parts)
  const upstreamDir = "upstream/base/ui"
  const upstream = await readdir(path.join(packageDir, upstreamDir))
  return ownStyleNames(
    files.map((part) => part.source),
    await Promise.all(upstream.map((name) => read(`${upstreamDir}/${name}`)))
  )
}

test("our own rules are their sources' classes in every style", async () => {
  const problems: string[] = []
  const styles: {
    ours: Record<string, string>
    upstream: Record<string, string>
  }[] = []
  for (const style of STYLES) {
    const maps = {
      ours: await loadStyleMap(style),
      upstream: await loadUpstreamStyleMap(style),
    }
    styles.push(maps)
    problems.push(
      ...(await sourcedRuleProblems(style, maps.ours, maps.upstream))
    )
  }
  // Only all 8 styles together tell a take or drop that matches nothing.
  problems.push(...filterProblems(styles))
  // A problem of a row itself, not of a style, is reported once.
  assert.deepEqual([...new Set(problems)], [])
})

test("every cn- name of our own components has one source row", async () => {
  assert.deepEqual(unsourcedNames(await ourNames()), [])
})

test("every cn- name in our own components is accounted for", async () => {
  assert.deepEqual(
    unaccountedNames(await ownSources(), SOURCED_RULES, BORROWED_NAMES),
    [],
    "a CLI name, a name with a SOURCED_RULES row, or one in BORROWED_NAMES with a reason"
  )
})

test("every source row is used by one of our own components", async () => {
  assert.deepEqual(unusedRows(await ourNames()), [])
})

test("a sourced rule differs between styles, or it is plain classes", async () => {
  assert.deepEqual(plainRows(await Promise.all(STYLES.map(loadStyleMap))), [])
})
