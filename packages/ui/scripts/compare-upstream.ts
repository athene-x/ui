// Compares the items we build with the ones shadcn publishes for the same
// style, so a change that drifts from upstream shows up as a difference.
//
//   node scripts/compare-upstream.ts [style...]   (default: every style)
//
// Needs network access and a finished `registry:build` (REGISTRY_OUT, default
// apps/web/public/r). Not part of `pnpm check`.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { format, type FormatConfig } from "oxfmt"

import { hooks } from "../upstream/base/hooks/_registry.ts"
import { lib } from "../upstream/base/lib/_registry.ts"
import { ui } from "../upstream/base/ui/_registry.ts"
import { OUR_OVERRIDES } from "./registry-items.ts"
import { STYLES } from "./styles.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const repoDir = path.resolve(packageDir, "../..")
const PUBLISHED = "https://ui.shadcn.com/r/styles"
const CONCURRENCY = 8

/** Items only we have: nothing published to compare with. */
const IGNORED_DEPENDENCIES: ReadonlySet<string> = new Set(["tokens"])

let formatConfig: Promise<FormatConfig> | undefined

function repoFormatConfig(): Promise<FormatConfig> {
  formatConfig ??= readFile(path.join(repoDir, ".oxfmtrc.json"), "utf8").then(
    (text) => {
      const { $schema: _schema, ...config } = JSON.parse(
        text
      ) as FormatConfig & {
        $schema?: string
      }
      const tailwind = config.sortTailwindcss
      return {
        ...config,
        ...(tailwind && typeof tailwind === "object"
          ? {
              sortTailwindcss: {
                ...tailwind,
                stylesheet: path.resolve(repoDir, tailwind.stylesheet ?? ""),
              },
            }
          : {}),
      }
    }
  )
  return formatConfig
}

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
  const result = await format("item.tsx", unified, await repoFormatConfig())
  if (result.errors.length > 0) {
    throw new Error(
      `oxfmt could not format the source: ${result.errors[0]!.message}`
    )
  }
  return result.code
}

type ItemJson = {
  dependencies?: string[]
  registryDependencies?: string[]
  files?: { path: string; content?: string }[]
}

/** Paths listed under "## Patches" in UPSTREAM.md. */
export function knownPatches(markdown: string): Set<string> {
  const section = markdown.split(/^## Patches$/m)[1] ?? ""
  return new Set(
    [...section.matchAll(/^- `([^`]+)`/gm)].map((match) => match[1]!)
  )
}

function dependencyName(dependency: string): string {
  return dependency.replace(/^.*\//, "").replace(/\.json$/, "")
}

function names(dependencies: string[] | undefined): string[] {
  return sorted([...new Set((dependencies ?? []).map(dependencyName))]).filter(
    (name) => !IGNORED_DEPENDENCIES.has(name)
  )
}

function sorted(values: string[] | undefined): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a copy; lib lacks toSorted
  return [...(values ?? [])].sort()
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

export type Difference = { item: string; what: string; known: boolean }

export async function compareItem(
  name: string,
  ours: ItemJson,
  theirs: ItemJson,
  style: string,
  patches: ReadonlySet<string>
): Promise<{ equal: boolean; differences: Difference[] }> {
  const differences: Difference[] = []
  const report = (what: string, known = false) =>
    differences.push({ item: name, what, known })

  if (!sameList(sorted(ours.dependencies), sorted(theirs.dependencies))) {
    report(
      `dependencies: ours [${sorted(ours.dependencies)}] vs shadcn [${sorted(theirs.dependencies)}]`
    )
  }
  if (
    !sameList(
      names(ours.registryDependencies),
      names(theirs.registryDependencies)
    )
  ) {
    report(
      `registryDependencies: ours [${names(ours.registryDependencies)}] vs shadcn [${names(theirs.registryDependencies)}]`
    )
  }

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
      report(`content of ${base} differs`, patches.has(our.path))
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
      const theirs = await fetchJson(`${PUBLISHED}/base-${style}/${name}.json`)
      return compareItem(name, ours, theirs, style, patches)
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
