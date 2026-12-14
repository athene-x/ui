// Ties every `cn-*` rule of our own components (UPSTREAM.md, "Own components")
// to one upstream rule of the same style. They have no upstream file to be
// compared with, so this is what keeps their look upstream's in all 8 styles,
// also after upstream changes a rule we copied from.
import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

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
 */
type SourcedRule = {
  ours: string
  from: string
  take?: readonly string[]
  drop?: readonly string[]
  add?: readonly string[]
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
    take: ["font-", "leading-", "tracking-", "uppercase"],
  },
  { ours: "cn-checkbox-group", from: "cn-radio-group" },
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

/** How our rules differ from what their rows take from upstream's. */
function sourcedRuleProblems(
  style: string,
  ours: Record<string, string>,
  upstream: Record<string, string>,
  rules: readonly SourcedRule[] = SOURCED_RULES
): string[] {
  return rules.flatMap((rule) => {
    const { ours: name, from, take, drop = [], add = [], why } = rule
    if ((drop.length > 0 || add.length > 0) && !why?.trim()) {
      return [`${name}: drop or add needs why`]
    }
    const source = classSet(upstream[from])
    if (source.length === 0) return [`${style}: upstream has no ${from}`]
    const taken = source.filter(
      (c) => !take || take.some((prefix) => c.startsWith(prefix))
    )
    const want = classSet(
      [...taken.filter((c) => !drop.includes(c)), ...add].join(" ")
    )
    const have = classSet(ours[name])
    return [
      ...want.filter((c) => !have.includes(c)).map((c) => `missing ${c}`),
      ...have.filter((c) => !want.includes(c)).map((c) => `extra ${c}`),
    ].map((text) => `${style}: ${name}: ${text}`)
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
function ownStyleNames(
  sources: string[],
  upstreamSources: string[]
): string[] {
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

function fixtureProblems(classes: string, rule = DESCRIPTION): string[] {
  return sourcedRuleProblems("s", { "cn-x": classes }, UPSTREAM_DESCRIPTION, [
    rule,
  ])
}

test("sourcedRuleProblems accepts the taken classes with drop and add", () => {
  assert.deepEqual(
    fixtureProblems("text-sm text-start text-muted-foreground"),
    []
  )
})

test("sourcedRuleProblems reports a missing and an extra class", () => {
  assert.deepEqual(fixtureProblems("text-sm text-start"), [
    "s: cn-x: missing text-muted-foreground",
  ])
  // `take` matches the whole class, so a variant's class is not taken.
  assert.deepEqual(
    fixtureProblems(
      "text-sm text-start text-muted-foreground group-data-[size=sm]/card:text-xs"
    ),
    ["s: cn-x: extra group-data-[size=sm]/card:text-xs"]
  )
})

test("sourcedRuleProblems takes the whole rule without take", () => {
  assert.deepEqual(
    fixtureProblems("text-sm text-muted-foreground", {
      ours: "cn-x",
      from: "cn-card-description",
    }),
    [
      "s: cn-x: missing group-data-[size=sm]/card:text-xs",
      "s: cn-x: missing text-left",
    ]
  )
})

test("sourcedRuleProblems requires why for drop or add", () => {
  const { why: _, ...silent } = DESCRIPTION
  assert.deepEqual(
    fixtureProblems("text-sm text-start text-muted-foreground", silent),
    ["cn-x: drop or add needs why"]
  )
})

test("sourcedRuleProblems reports a source upstream does not have", () => {
  assert.deepEqual(
    sourcedRuleProblems("s", { "cn-x": "text-sm" }, {}, [DESCRIPTION]),
    ["s: upstream has no cn-card-description"]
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
  for (const style of STYLES) {
    problems.push(
      ...sourcedRuleProblems(
        style,
        await loadStyleMap(style),
        await loadUpstreamStyleMap(style)
      )
    )
  }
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
