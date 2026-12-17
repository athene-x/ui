// Compares the items we build with the ones shadcn publishes for the same
// style, so a change that drifts from upstream shows up as a difference.
//
//   node scripts/compare-upstream.ts [style...]   (default: every style)
//
// Needs network access and a finished `registry:build` (REGISTRY_OUT, default
// apps/web/public/r). Not part of `pnpm check`.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { hooks } from "../upstream/base/hooks/_registry.ts"
import { lib } from "../upstream/base/lib/_registry.ts"
import { ui } from "../upstream/base/ui/_registry.ts"
import { formatSource } from "./format.ts"
import { OUR_OVERRIDES } from "./registry-items.ts"
import { STYLES } from "./styles.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const repoDir = path.resolve(packageDir, "../..")
const PUBLISHED = "https://ui.shadcn.com/r/styles"
const CONCURRENCY = 8

/** Items only we have: nothing published to compare with. */
const IGNORED_DEPENDENCIES: ReadonlySet<string> = new Set(["tokens"])

function central(kind: string, name: string): string {
  return kind === "ui" || kind === "components"
    ? `@/ui/${name}`
    : `@/ui/${kind}/${name}`
}

/**
 * Turns the imports between items (shadcn's `@/registry/base-<style>/ui/x`
 * and our `@/components/athene-x/x`) into one form, then formats the source
 * with the repo's oxfmt config, which sorts imports and Tailwind classes.
 */
export async function normalizeItemSource(
  source: string,
  style: string
): Promise<string> {
  const theirs = new RegExp(
    `(["'])@/registry/base-${style}/(ui|hooks|lib)/([^"']+)\\1`,
    "g"
  )
  const ours = /(["'])@\/(components|hooks|lib)\/athene-x\/([^"']+)\1/g
  const unified = source
    .replace(
      theirs,
      (_, q: string, kind: string, name: string) =>
        `${q}${central(kind, name)}${q}`
    )
    .replace(
      ours,
      (_, q: string, kind: string, name: string) =>
        `${q}${central(kind, name)}${q}`
    )
  return formatSource("item.tsx", unified)
}

type ItemJson = {
  dependencies?: string[]
  registryDependencies?: string[]
  files?: { path: string; content?: string }[]
}

/**
 * Paths listed (`` - `path` ``) under `## <heading>` in a markdown file, up to
 * the next `## ` heading.
 */
export function listedUnder(markdown: string, heading: string): Set<string> {
  const after = markdown.split(new RegExp(`^## ${heading}$`, "m"))[1] ?? ""
  const section = after.split(/^## /m)[0]!
  return new Set(
    [...section.matchAll(/^- `([^`]+)`/gm)].map((match) => match[1]!)
  )
}

/** Paths listed under "## Patches" in UPSTREAM.md. */
export function knownPatches(markdown: string): Set<string> {
  return listedUnder(markdown, "Patches")
}

function dependencyName(dependency: string): string {
  return dependency.replace(/^.*\//, "").replace(/\.json$/, "")
}

function names(dependencies: string[] | undefined): string[] {
  return sorted([...new Set((dependencies ?? []).map(dependencyName))]).filter(
    (name) => !IGNORED_DEPENDENCIES.has(name)
  )
}

/** Package names without a version: `@base-ui/react@^1` is `@base-ui/react`. */
function packageNames(dependencies: string[] | undefined): string[] {
  return sorted([
    ...new Set(
      (dependencies ?? []).map((dependency) =>
        dependency.replace(/(?<=.)@.*$/, "")
      )
    ),
  ])
}

function sorted(values: string[] | undefined): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a copy; lib lacks toSorted
  return [...(values ?? [])].sort()
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

export type Difference = { item: string; what: string; known: boolean }

/**
 * `client` is our `<name>-client` item, if ours has one: the part of a
 * component we changed that needs the client (UPSTREAM.md). Ours installs it
 * as a registry dependency, so what it depends on is not lacking.
 */
export async function compareItem(
  name: string,
  ours: ItemJson,
  theirs: ItemJson,
  style: string,
  patches: ReadonlySet<string>,
  client?: ItemJson
): Promise<{ equal: boolean; differences: Difference[] }> {
  const differences: Difference[] = []
  // An item with a file under Patches is one we changed on purpose, so a
  // difference in its content is known, and so is a dependency it adds. A
  // dependency of upstream's that ours lacks is not: what we change only
  // adds, so the client would miss something upstream's code needs.
  const changed = (ours.files ?? []).some((file) => patches.has(file.path))
  const withClient =
    client !== undefined &&
    names(ours.registryDependencies).includes(`${name}-client`)
  const installed = {
    dependencies: [
      ...(ours.dependencies ?? []),
      ...((withClient && client.dependencies) || []),
    ],
    registryDependencies: [
      ...(ours.registryDependencies ?? []),
      ...((withClient && client.registryDependencies) || []),
    ],
  }
  const report = (what: string, known = changed) =>
    differences.push({ item: name, what, known })

  const reportList = (
    kind: string,
    our: string[],
    their: string[],
    // Names without versions, for what ours lacks.
    ourNames: string[] = our,
    theirNames: string[] = their
  ) => {
    if (sameList(our, their)) return
    report(`${kind}: ours [${our}] vs shadcn [${their}]`)
    const dropped = theirNames.filter(
      (dependency) => !ourNames.includes(dependency)
    )
    if (changed && dropped.length > 0) {
      report(`${kind}: ours lacks [${dropped}]`, false)
    }
  }
  reportList(
    "dependencies",
    sorted(ours.dependencies),
    sorted(theirs.dependencies),
    packageNames(installed.dependencies),
    packageNames(theirs.dependencies)
  )
  reportList(
    "registryDependencies",
    names(ours.registryDependencies),
    names(theirs.registryDependencies),
    names(installed.registryDependencies)
  )

  const theirFiles = new Map(
    (theirs.files ?? []).map((file) => [path.basename(file.path), file])
  )
  const ourFiles = new Map(
    (ours.files ?? []).map((file) => [path.basename(file.path), file])
  )
  for (const base of new Set([...theirFiles.keys(), ...ourFiles.keys()])) {
    const our = ourFiles.get(base)
    const their = theirFiles.get(base)
    if (!our || !their) {
      report(`file ${base} only in ${our ? "ours" : "shadcn"}`)
      continue
    }
    const [a, b] = await Promise.all([
      normalizeItemSource(our.content ?? "", style),
      normalizeItemSource(their.content ?? "", style),
    ])
    if (a !== b) {
      report(`content of ${base} differs`)
    }
  }
  return {
    equal: differences.length === 0,
    differences,
  }
}

async function fetchJson(url: string): Promise<ItemJson> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`GET ${url} failed: ${response.status}`)
  }
  return (await response.json()) as ItemJson
}

async function pool<T, R>(
  inputs: T[],
  work: (input: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = Array.from({ length: inputs.length })
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, inputs.length) }, async () => {
      while (next < inputs.length) {
        const index = next++
        results[index] = await work(inputs[index]!)
      }
    })
  )
  return results
}

async function main(): Promise<void> {
  const requested = process.argv.slice(2)
  const styles = requested.length > 0 ? requested : [...STYLES]
  for (const style of styles) {
    if (!(STYLES as readonly string[]).includes(style)) {
      throw new Error(`unknown style ${style}; use one of ${STYLES.join(", ")}`)
    }
  }
  const outDir = path.resolve(
    process.env.REGISTRY_OUT ?? path.join(repoDir, "apps/web/public/r")
  )
  const patches = knownPatches(
    await readFile(path.join(packageDir, "UPSTREAM.md"), "utf8")
  )
  const itemNames = [...ui, ...hooks, ...lib]
    .map((item) => item.name)
    .filter((name) => !OUR_OVERRIDES.has(name))

  let unknown = 0
  for (const style of styles) {
    const results = await pool(itemNames, async (name) => {
      const ours = JSON.parse(
        await readFile(
          path.join(outDir, `base-${style}`, `${name}.json`),
          "utf8"
        )
      ) as ItemJson
      const client = await readFile(
        path.join(outDir, `base-${style}`, `${name}-client.json`),
        "utf8"
      ).then(
        (text) => JSON.parse(text) as ItemJson,
        () => undefined
      )
      const theirs = await fetchJson(`${PUBLISHED}/base-${style}/${name}.json`)
      return compareItem(name, ours, theirs, style, patches, client)
    })
    const differences = results.flatMap((result) => result.differences)
    const known = differences.filter((difference) => difference.known)
    const unknownDifferences = differences.filter(
      (difference) => !difference.known
    )
    const differing = new Set(unknownDifferences.map((d) => d.item)).size
    console.log(
      `base-${style}: ${itemNames.length} compared, ${results.filter((r) => r.equal).length} equal, ${differing} differing, ${known.length} known`
    )
    for (const difference of known) {
      console.log(`  known  ${difference.item}: ${difference.what}`)
    }
    for (const difference of unknownDifferences) {
      console.log(`  DIFF   ${difference.item}: ${difference.what}`)
    }
    unknown += unknownDifferences.length
  }
  if (unknown > 0) {
    process.exitCode = 1
  }
}

if (import.meta.main) {
  await main()
}
