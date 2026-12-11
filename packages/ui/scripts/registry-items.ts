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
  return Promise.all(
    mergeItems(upstream, ours).map((item) => withCnDependency(item))
  )
}
