// Our stories show that a component used with upstream's props renders as
// upstream's (the `…MatchesUpstream` stories) by rendering it next to a copy
// of upstream's component. A copy does not move with the next pin, so this
// test keeps each one equal to upstream's source. A copy sits between two
// comments in the stories file:
//
//   // upstream-replica: <file> <Name> <Name> …
//   function UpstreamName(…) { … }   (upstream's declarations, in that order)
//   // end upstream-replica
//
// <file> is upstream/base/ui/<file>.tsx and each <Name> a top-level
// declaration in it. Inside the copy only the names differ: `Name` becomes
// `UpstreamName` and `name` becomes `upstreamName`. Both sides are formatted
// with the repo's oxfmt config before they are compared, so a renamed line
// that wraps differently is still equal.
import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { formatSource } from "./format.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const srcDir = path.join(packageDir, "src")

type Replica = {
  /** The stories file, relative to src. */
  file: string
  /** upstream/base/ui/<upstream>.tsx */
  upstream: string
  names: string[]
  /** The copy, as written between the comments. */
  text: string
}

const START = /^\/\/ upstream-replica: ([a-z0-9-]+)((?: [A-Za-z_$][\w$]*)+)\s*$/
const END = /^\/\/ end upstream-replica\s*$/

/** The marked copies in a stories file. Throws on an unclosed marker. */
function replicasIn(file: string, source: string): Replica[] {
  const replicas: Replica[] = []
  let open: { upstream: string; names: string[]; lines: string[] } | undefined
  for (const line of source.split("\n")) {
    const start = START.exec(line)
    if (start) {
      assert.equal(open, undefined, `${file}: replica inside a replica`)
      open = {
        upstream: start[1]!,
        names: start[2]!.trim().split(" "),
        lines: [],
      }
    } else if (END.test(line)) {
      assert.ok(open, `${file}: end without a start`)
      replicas.push({
        file,
        upstream: open.upstream,
        names: open.names,
        text: open.lines.join("\n"),
      })
      open = undefined
    } else if (open && line.trim() !== "// oxfmt-ignore") {
      // The marker keeps a line that renaming made too long as upstream has it.
      open.lines.push(line)
    }
  }
  assert.equal(open, undefined, `${file}: replica not closed`)
  return replicas
}

/** The top-level declarations of a source by name, each as written. */
function topLevelDeclarations(source: string): Map<string, string> {
  const boundary =
    /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?\s*([\w$]+)|(?:const|let|var|class)\s+([\w$]+)|(?:type|interface)\s+[\w$]+|import\b|export\s*\{)/gm
  const starts = [...source.matchAll(boundary)]
  const map = new Map<string, string>()
  starts.forEach((match, index) => {
    const name = match[1] ?? match[2]
    if (name === undefined) return
    map.set(
      name,
      source
        .slice(match.index, starts[index + 1]?.index ?? source.length)
        .trim()
    )
  })
  return map
}

/** The copy with upstream's names back: `UpstreamX` to `X`, `upstreamX` to `x`. */
function withUpstreamNames(text: string): string {
  return text
    .replace(/\bUpstream([A-Z][\w$]*)/g, "$1")
    .replace(
      /\bupstream([A-Z])([\w$]*)/g,
      (_, first: string, rest: string) => `${first.toLowerCase()}${rest}`
    )
}

/** Differences between a copy and upstream's source, empty when they match. */
async function replicaProblems(
  replica: Replica,
  upstreamSource: string
): Promise<string[]> {
  const declarations = topLevelDeclarations(upstreamSource)
  const missing = replica.names.filter((name) => !declarations.has(name))
  if (missing.length > 0) {
    return [`upstream's ${replica.upstream}.tsx has no ${missing.join(", ")}`]
  }
  const ours = await formatSource(
    "replica.tsx",
    withUpstreamNames(replica.text)
  )
  const theirs = await formatSource(
    "replica.tsx",
    replica.names.map((name) => declarations.get(name)).join("\n\n")
  )
  if (ours === theirs) return []
  const a = ours.split("\n")
  const b = theirs.split("\n")
  const line = a.findIndex((text, index) => text !== b[index])
  return [
    `differs from upstream's ${replica.upstream}.tsx at line ${line + 1} of the copy:\n  ours:     ${a[line] ?? "(end)"}\n  upstream: ${b[line] ?? "(end)"}`,
  ]
}

async function storiesFiles(): Promise<string[]> {
  const found: string[] = []
  for await (const f of glob("**/*.stories.tsx", { cwd: srcDir })) {
    if (!f.startsWith("examples/")) found.push(f)
  }
  return found
}

const UPSTREAM_BADGE = `import { cva } from "class-variance-authority"

const badgeVariants = cva("cn-badge inline-flex", {
  variants: { variant: { default: "cn-badge-variant-default" } },
})

function Badge({ className, variant = "default", ...props }) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
`

const COPY = `// upstream-replica: badge badgeVariants Badge
const upstreamBadgeVariants = cva("cn-badge inline-flex", {
  variants: { variant: { default: "cn-badge-variant-default" } },
})

function UpstreamBadge({ className, variant = "default", ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn(upstreamBadgeVariants({ variant }), className)}
      {...props}
    />
  )
}
// end upstream-replica
`

test("a copy matches upstream's source when only the names differ", async () => {
  const [replica] = replicasIn("x.stories.tsx", COPY)
  assert.deepEqual(replica!.names, ["badgeVariants", "Badge"])
  assert.deepEqual(await replicaProblems(replica!, UPSTREAM_BADGE), [])
})

test("a copy no longer matches when upstream changes a class", async () => {
  const [replica] = replicasIn("x.stories.tsx", COPY)
  const problems = await replicaProblems(
    replica!,
    UPSTREAM_BADGE.replace("cn-badge inline-flex", "cn-badge inline-grid")
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0]!, /inline-flex/)
  assert.match(problems[0]!, /inline-grid/)
})

test("a copy names declarations upstream has", async () => {
  const [replica] = replicasIn(
    "x.stories.tsx",
    COPY.replace("badgeVariants Badge", "badgeVariants Badge BadgeGroup")
  )
  assert.deepEqual(await replicaProblems(replica!, UPSTREAM_BADGE), [
    "upstream's badge.tsx has no BadgeGroup",
  ])
})

test("every copy of upstream's code in our stories matches upstream", async () => {
  const problems: string[] = []
  const covered = new Set<string>()
  for (const file of await storiesFiles()) {
    const source = await readFile(path.join(srcDir, file), "utf8")
    const replicas = replicasIn(file, source)
    for (const replica of replicas) {
      covered.add(replica.upstream)
      const upstream = await readFile(
        path.join(packageDir, "upstream/base/ui", `${replica.upstream}.tsx`),
        "utf8"
      )
      for (const problem of await replicaProblems(replica, upstream)) {
        problems.push(`${file}: ${problem}`)
      }
    }
    // A copy outside the comments would not be checked.
    const inside = replicas.map((replica) => replica.text).join("\n")
    for (const match of source.matchAll(
      /^(?:function\s+(Upstream[A-Z][\w$]*)|const\s+(upstream[A-Z][\w$]*Variants)\b)/gm
    )) {
      const name = match[1] ?? match[2]
      if (!new RegExp(`^(?:function|const)\\s+${name}\\b`, "m").test(inside)) {
        problems.push(`${file}: ${name} is outside an upstream-replica`)
      }
    }
  }
  assert.deepEqual(problems, [])
  // The pilots each have one; a component converted later adds its own.
  for (const name of [
    "accordion",
    "alert",
    "alert-dialog",
    "aspect-ratio",
    "attachment",
    "avatar",
    "badge",
    "breadcrumb",
    "bubble",
    "button",
    "button-group",
    "calendar",
    "card",
    "carousel",
    "chart",
    "checkbox",
    "code-block",
    "collapsible",
    "combobox",
    "command",
    "context-menu",
    "dialog",
    "drawer",
    "dropdown-menu",
    "empty",
    "field",
    "hover-card",
    "input",
    "input-group",
    "input-otp",
    "item",
    "kbd",
    "label",
    "marker",
    "menubar",
    "message",
    "message-scroller",
    "native-select",
    "navigation-menu",
    "pagination",
    "popover",
    "progress",
    "questionnaire",
    "radio-group",
    "resizable",
    "scroll-area",
    "select",
    "separator",
    "sheet",
    "sidebar",
    "skeleton",
    "slider",
    "spinner",
    "switch",
    "table",
    "tabs",
    "textarea",
    "toast",
    "toggle",
    "toggle-group",
    "tooltip",
    "trace",
  ]) {
    assert.ok(covered.has(name), `a replica of upstream's ${name}`)
  }
})
