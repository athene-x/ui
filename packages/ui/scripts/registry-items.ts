// Builds the list of registry items: the pristine upstream shadcn items
// (upstream/base/{ui,hooks,lib}/_registry.ts) mapped into src/, plus our own
// items from registry.json.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { hooks } from "../upstream/base/hooks/_registry.ts"
import { lib } from "../upstream/base/lib/_registry.ts"
import { ui } from "../upstream/base/ui/_registry.ts"

export type RegistryItem = {
  name: string
  type: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: { path: string; content?: string; type: string; target?: string }[]
  [key: string]: unknown
}

/** Names where our item replaces the upstream one instead of clashing. */
export const OUR_OVERRIDES: ReadonlySet<string> = new Set(["utils"])

const packageDir = path.resolve(import.meta.dirname, "..")
const folders = { ui: "components", hooks: "hooks", lib: "lib" } as const

function toSrcPath(file: string): string {
  const match = /^(ui|hooks|lib)\/(.+)$/.exec(file)
  if (!match) {
    throw new Error(`${file} is not in ui/, hooks/ or lib/`)
  }
  return `src/${folders[match[1] as keyof typeof folders]}/${match[2]}`
}

function fromUpstream(item: RegistryItem): RegistryItem {
  const { meta: _meta, ...rest } = item
  return {
    ...rest,
    ...(item.files && {
      files: item.files.map((file) => ({
        ...file,
        path: toSrcPath(file.path),
      })),
    }),
  }
}

/**
 * Items the earlier registry had and this one does not (MIGRATION.md): the
 * themes, now a project's own CSS, and the copy button, now in `code-block`.
 */
const REMOVED_ITEMS = /^(?:theme-.+|code-block-copy-button)$/

/** The names in `items` that MIGRATION.md says were removed, in order. */
export function removedItemNames(items: readonly RegistryItem[]): string[] {
  return items
    .map((item) => item.name)
    .filter((name) => REMOVED_ITEMS.test(name))
}

/** Joins upstream and our items; a name in both must be in OUR_OVERRIDES. */
export function mergeItems(
  upstream: RegistryItem[],
  ours: RegistryItem[]
): RegistryItem[] {
  const ourNames = new Set(ours.map((item) => item.name))
  for (const item of upstream) {
    if (ourNames.has(item.name) && !OUR_OVERRIDES.has(item.name)) {
      throw new Error(
        `${item.name} is in both upstream and registry.json; add it to OUR_OVERRIDES to replace it`
      )
    }
  }
  return [...upstream.filter((item) => !ourNames.has(item.name)), ...ours]
}

const importsCn = /\bfrom\s+["']cn["']/

/**
 * Adds the `cn` package to an item whose files import it, as shadcn's
 * published items do, so `shadcn add` installs it in the project.
 */
async function withCnDependency(item: RegistryItem): Promise<RegistryItem> {
  const sources = await Promise.all(
    (item.files ?? []).map((file) =>
      readFile(path.join(packageDir, file.path), "utf8")
    )
  )
  const dependencies = item.dependencies ?? []
  if (!sources.some((source) => importsCn.test(source))) return item
  if (dependencies.includes("cn")) return item
  return { ...item, dependencies: [...dependencies, "cn"] }
}

// `from "..."`, a bare `import "..."` and `import("...")`, with or without a
// .ts/.tsx extension. `internal/*` is build-time only and never matches.
const packageImport =
  /(?:\bfrom|\bimport)\s*\(?\s*["']@athene-x\/ui\/((?:components|lib|hooks)\/[\w-]+)(?:\.tsx?)?["']/g

/**
 * Names of the items whose files these sources import
 * (`@athene-x/ui/components|lib|hooks/<name>`) that are not yet in the item's
 * registryDependencies. Skips the item itself and `@athene-x/ui/internal/*`.
 * Throws when an import points at a file no item owns.
 */
export function missingInternalDependencies(
  item: RegistryItem,
  sources: string[],
  ownerOf: ReadonlyMap<string, string>
): string[] {
  const missing = new Set<string>()
  for (const source of sources) {
    for (const [, target] of source.matchAll(packageImport)) {
      const owner = ownerOf.get(target!)
      if (owner === undefined) {
        throw new Error(
          `${item.name} imports @athene-x/ui/${target}, which no registry item owns`
        )
      }
      if (owner !== item.name && !item.registryDependencies?.includes(owner)) {
        missing.add(owner)
      }
    }
  }
  return [...missing]
}

async function readSources(item: RegistryItem): Promise<string[]> {
  return Promise.all(
    (item.files ?? []).map((file) =>
      readFile(path.join(packageDir, file.path), "utf8")
    )
  )
}

async function withInternalDependencies(
  item: RegistryItem,
  ownerOf: ReadonlyMap<string, string>
): Promise<RegistryItem> {
  const missing = missingInternalDependencies(
    item,
    await readSources(item),
    ownerOf
  )
  if (missing.length === 0) return item
  return {
    ...item,
    registryDependencies: [...(item.registryDependencies ?? []), ...missing],
  }
}

export async function loadRegistryItems(): Promise<RegistryItem[]> {
  const ours = (
    JSON.parse(
      await readFile(path.join(packageDir, "registry.json"), "utf8")
    ) as {
      items: RegistryItem[]
    }
  ).items
  const upstream = [...ui, ...hooks, ...lib].map((item) =>
    fromUpstream(item as RegistryItem)
  )
  const merged = mergeItems(upstream, ours)
  // "lib/warn" -> "warn": the item that owns the file behind an import.
  const ownerOf = new Map(
    merged.flatMap((item) =>
      (item.files ?? []).map((file): [string, string] => [
        file.path.replace(/^src\//, "").replace(/\.tsx?$/, ""),
        item.name,
      ])
    )
  )
  return Promise.all(
    merged.map(async (item) =>
      withCnDependency(await withInternalDependencies(item, ownerOf))
    )
  )
}

// A static import or re-export at the start of a statement (so a `from "x"`
// in a comment or string never counts): its clause is a default name, a
// default plus `{…}` or `* as x`, `* as x`, `*` or `{…}` (multi-line), and
// `from` follows it directly.
const staticImport =
  /(?:^|;)[ \t]*(?:import|export)\s+(type\s+)?(\w+\s*,\s*\{[^}]*\}|\w+\s*,\s*\*\s*as\s+\w+|\*\s*as\s+\w+|\*|\{[^}]*\}|\w+)\s*from\s*["']([^"']+)["']/gm
const bareImport = /(?:^|;)[ \t]*import\s*["']([^"']+)["']/gm
const dynamicImport = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g

/** `{ type A, type B }`: every specifier is a type, so nothing loads. */
function onlyTypes(clause: string): boolean {
  if (!clause.startsWith("{")) return false
  const specifiers = clause
    .slice(1, -1)
    .split(",")
    .map((specifier) => specifier.trim())
    .filter(Boolean)
  return (
    specifiers.length > 0 &&
    specifiers.every((specifier) => /^type\s/.test(specifier))
  )
}

/** "@base-ui/react/use-render" -> "@base-ui/react", "a/b" -> "a". */
function packageName(specifier: string): string {
  return specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/")
}

function isPackage(specifier: string): boolean {
  return !(
    specifier.startsWith(".") ||
    specifier.startsWith("/") ||
    specifier.startsWith("node:") ||
    specifier === "@athene-x/ui" ||
    specifier.startsWith("@athene-x/ui/")
  )
}

/**
 * The npm packages a source imports as a value, sorted and unique: static
 * imports and re-exports, bare imports and `import("…")`. Skips `import type`,
 * `export type`, a `{…}` whose specifiers are all `type`, relative paths,
 * `@athene-x/ui/…` and `node:`. A subpath counts as its package.
 */
export function packageImports(source: string): string[] {
  const specifiers = [
    ...[...source.matchAll(staticImport)]
      .filter(([, type, clause]) => !type && !onlyTypes(clause!))
      .map((match) => match[3]!),
    ...[...source.matchAll(bareImport)].map((match) => match[1]!),
    ...[...source.matchAll(dynamicImport)].map((match) => match[1]!),
  ]
  // oxlint-disable-next-line unicorn/no-array-sort -- a copy; lib lacks toSorted
  return [...new Set(specifiers.filter(isPackage).map(packageName))].sort()
}

/** "@dnd-kit/react@0.5.3" -> "@dnd-kit/react"; "cn" -> "cn". */
function dependencyName(dependency: string): string {
  const at = dependency.lastIndexOf("@")
  return at > 0 ? dependency.slice(0, at) : dependency
}

/**
 * What is wrong with an item's `dependencies`: a package its files import
 * that neither it nor `provided` (what every client already has) lists, a
 * package it lists but does not import, and a listed package whose exact
 * version in package.json (`x.y.z`, not `catalog:` or a range) it omits.
 */
export function dependencyProblems(
  item: RegistryItem,
  sources: string[],
  provided: ReadonlySet<string>,
  versions: Readonly<Record<string, string>>
): string[] {
  // One sorted list across the files: each statement starts its own line.
  const imported = packageImports(sources.join("\n"))
  const listed = item.dependencies ?? []
  const listedNames = new Set(listed.map(dependencyName))
  const problems = imported
    .filter((name) => !provided.has(name) && !listedNames.has(name))
    .map(
      (name) =>
        `${item.name}: imports ${name}, which is not in its dependencies`
    )
  for (const dependency of listed) {
    const name = dependencyName(dependency)
    if (!imported.includes(name)) {
      problems.push(`${item.name}: lists ${name}, which it does not import`)
    }
    const version = versions[name]
    if (
      version !== undefined &&
      /^\d+\.\d+\.\d+$/.test(version) &&
      dependency !== `${name}@${version}`
    ) {
      problems.push(
        `${item.name}: package.json pins ${name} to ${version}, so list ${name}@${version}`
      )
    }
  }
  return problems
}
