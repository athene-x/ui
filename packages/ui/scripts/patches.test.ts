// Keeps the "Patches" list in UPSTREAM.md exact and guards the rule that our
// changes only add to upstream (see UPSTREAM.md). The files upstream would
// give us are written once, with `vendor-upstream.ts --write-src=<dir>`, into
// a temporary directory that is removed when the file's tests end, whether
// they pass or fail. The directory is outside the repo: oxfmt finds the
// repo's config from the working directory (packages/ui), not from the path
// it formats, so the files come out formatted exactly like src/.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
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
  return /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*["']use client["']/.test(source)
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

/** Names x of `has-data-[x`, `group-has-data-[x`, `in-data-[x`, `**:data-[x`. */
async function reactiveAttributes(): Promise<Set<string>> {
  const upstream = path.join(packageDir, "upstream")
  const files = [
    ...(await readdir(path.join(upstream, "styles")))
      .filter((name) => /^style-.*\.css$/.test(name))
      .map((name) => path.join(upstream, "styles", name)),
    ...(await readdir(path.join(upstream, "base/ui"))).map((name) =>
      path.join(upstream, "base/ui", name)
    ),
  ]
  const names = new Set<string>()
  for (const file of files) {
    const text = await readFile(file, "utf8")
    for (const match of text.matchAll(
      /(?:has-data-|in-data-|\*\*:data-)\[([a-z][a-z0-9-]*)/g
    )) {
      names.add(match[1]!)
    }
  }
  return names
}

function dataAttributes(source: string | undefined): Set<string> {
  return new Set(
    [...(source ?? "").matchAll(/\bdata-([a-z][a-z0-9-]*)/g)].map(
      (match) => match[1]!
    )
  )
}

test("we add no attribute that an upstream ancestor selector reacts to", async () => {
  const reactive = await reactiveAttributes()
  assert.ok(
    reactive.has("variant") && reactive.has("size"),
    "the scan found the known names"
  )
  const added: string[] = []
  for (const file of await patches()) {
    if (!file.startsWith("src/components/")) continue
    // Upstream's one file against ours and its client part together.
    const ours = dataAttributes(await withClientPart(file))
    const theirs = dataAttributes(
      await readOrUndefined(path.join(treeDir, file.slice("src/".length)))
    )
    const allowed = ALLOWED_REACTIVE_ATTRIBUTES[file] ?? []
    for (const name of ours) {
      if (
        !theirs.has(name) &&
        reactive.has(name) &&
        !allowed.includes(`data-${name}`)
      ) {
        added.push(`${file}: data-${name}`)
      }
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
