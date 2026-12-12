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
