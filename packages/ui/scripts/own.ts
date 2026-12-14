// The components we add ourselves: files in src/components that upstream has
// no file for. They are listed under "## Own components" in UPSTREAM.md, not
// under Patches, and the guards of scripts/patches.test.ts read them with the
// patched ones. See scripts/own.test.ts.
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

import { hooks } from "../upstream/base/hooks/_registry.ts"
import { lib } from "../upstream/base/lib/_registry.ts"
import { ui } from "../upstream/base/ui/_registry.ts"
import { listedUnder } from "./compare-upstream.ts"
import { loadUpstreamStyleMap, STYLES } from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

function sorted(values: Iterable<string>): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a copy; lib lacks toSorted
  return [...values].sort()
}

/**
 * `src/components/<name>.tsx` for every `.tsx` file in `componentsDir` that
 * `upstreamUiDir` has no file of the same name for, sorted. Stories, type
 * tests and client parts (`<name>-client.tsx`, part of their `<name>.tsx`)
 * are not components.
 */
export async function ownComponents(
  componentsDir: string = path.join(packageDir, "src/components"),
  upstreamUiDir: string = path.join(packageDir, "upstream/base/ui")
): Promise<string[]> {
  const upstream = new Set(await readdir(upstreamUiDir))
  return sorted(
    (await readdir(componentsDir))
      .filter((name) => name.endsWith(".tsx"))
      .filter(
        (name) =>
          !/\.(?:stories|type-test)\.tsx$/.test(name) &&
          !name.endsWith("-client.tsx")
      )
      .filter((name) => !upstream.has(name))
      .map((name) => `src/components/${name}`)
  )
}

/** Paths listed under "## Own components" in UPSTREAM.md. */
export function knownOwn(markdown: string): Set<string> {
  return listedUnder(markdown, "Own components")
}

/** The names upstream already uses, which our own components must not. */
export type UpstreamNames = {
  /** Registry item names of upstream's ui, hooks and lib. */
  items: ReadonlySet<string>
  /** What `upstream/base/ui/*.tsx` export. */
  exports: ReadonlySet<string>
  /** The `data-slot` values `upstream/base/ui/*.tsx` set. */
  slots: ReadonlySet<string>
  /** The `cn-*` names of upstream's eight style files. */
  styleNames: ReadonlySet<string>
}

/** The names a source exports, under the name they are exported as. */
function exportedNames(source: string): string[] {
  const found: string[] = []
  for (const [, name] of source.matchAll(
    /^export\s+(?:default\s+)?(?:async\s+)?(?:declare\s+)?(?:function\s*\*?|const|let|var|class|type|interface|enum)\s+([A-Za-z_$][\w$]*)/gm
  )) {
    found.push(name!)
  }
  for (const [, list] of source.matchAll(
    /^export\s+(?:type\s+)?\{([^}]*)\}/gm
  )) {
    for (const entry of list!.split(",")) {
      const name = entry
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)
        .at(-1)
      if (name) found.push(name)
    }
  }
  return found
}

/**
 * The literal `data-slot` values a source sets: as a JSX attribute
 * (`data-slot="x"`), an object key (`"data-slot": "x"`) or useRender's
 * `state: { slot: "x" }`.
 */
function slotValues(source: string): string[] {
  return [
    ...source.matchAll(
      /(?<![\w-])data-slot=(?:"([^"]*)"|'([^']*)')|["']data-slot["']\s*:\s*(?:"([^"]*)"|'([^']*)')|(?<![\w$.-])slot:\s*(?:"([^"]*)"|'([^']*)')/g
    ),
  ].map((match) => match.slice(1).find((value) => value !== undefined)!)
}

function cnNames(source: string): string[] {
  return [...source.matchAll(/(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*/g)].map(
    (match) => match[0]
  )
}

/** Reads the names upstream uses, from `upstream/`. */
export async function upstreamNames(
  upstreamDir: string = path.join(packageDir, "upstream")
): Promise<UpstreamNames> {
  const exports = new Set<string>()
  const slots = new Set<string>()
  const uiDir = path.join(upstreamDir, "base/ui")
  for (const name of await readdir(uiDir)) {
    if (!name.endsWith(".tsx")) continue
    const source = await readFile(path.join(uiDir, name), "utf8")
    for (const exported of exportedNames(source)) exports.add(exported)
    for (const slot of slotValues(source)) slots.add(slot)
  }
  const styleNames = new Set<string>()
  for (const style of STYLES) {
    for (const name of Object.keys(await loadUpstreamStyleMap(style))) {
      styleNames.add(name)
    }
  }
  return {
    items: new Set([...ui, ...hooks, ...lib].map((item) => item.name)),
    exports,
    slots,
    styleNames,
  }
}

/**
 * The names our own components take that upstream already uses (decision
 * M2: upstream keeps its names, ours change), for each component `name` (its
 * registry item name) and `source`: the item name, an export, a `data-slot`
 * in our namespace (`<name>` or `<name>-*`) and a `cn-<name>*` style name. A
 * slot outside the namespace must be one an upstream part sets, which a
 * composed upstream part may carry; any other is reported.
 */
export function ownCollisions(
  own: { name: string; source: string }[],
  upstream: UpstreamNames
): string[] {
  const problems: string[] = []
  for (const { name, source } of own) {
    const inNamespace = (value: string) =>
      value === name || value.startsWith(`${name}-`)
    if (upstream.items.has(name)) {
      problems.push(`${name}: registry item name is upstream's`)
    }
    for (const exported of new Set(exportedNames(source))) {
      if (upstream.exports.has(exported)) {
        problems.push(`${name}: export ${exported} is upstream's`)
      }
    }
    for (const slot of new Set(slotValues(source))) {
      if (inNamespace(slot)) {
        if (upstream.slots.has(slot)) {
          problems.push(`${name}: data-slot ${slot} is upstream's`)
        }
      } else if (!upstream.slots.has(slot)) {
        problems.push(
          `${name}: data-slot ${slot} is neither ${name}-* nor an upstream part's`
        )
      }
    }
    for (const style of new Set(cnNames(source))) {
      if (
        inNamespace(style.slice("cn-".length)) &&
        upstream.styleNames.has(style)
      ) {
        problems.push(`${name}: ${style} is upstream's`)
      }
    }
  }
  return problems
}
