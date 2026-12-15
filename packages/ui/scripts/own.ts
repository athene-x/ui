// The components we add ourselves: files in src/components that upstream has
// no file for. They are listed under "## Own components" in UPSTREAM.md, not
// under Patches, and the guards of scripts/patches.test.ts read them with the
// patched ones. See scripts/own.test.ts.
import { existsSync } from "node:fs"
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
 * tests, browser tests, examples and client parts (`<name>-client.tsx`, part
 * of their `<name>.tsx`) are not components.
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
          !/\.(?:stories|browser\.test|examples|type-test)\.tsx$/.test(name) &&
          !name.endsWith("-client.tsx")
      )
      .filter((name) => !upstream.has(name))
      .map((name) => `src/components/${name}`)
  )
}

export type OwnSource = {
  /** The component, such as `src/components/timeline.tsx`. */
  file: string
  /** Its registry item name. */
  name: string
  /** The component file, then its client part if it has one. */
  parts: { file: string; source: string }[]
}

/** Each of `files` under `root`, with its `<name>-client.tsx` if it has one. */
export async function ownSources(
  files?: string[],
  root: string = packageDir
): Promise<OwnSource[]> {
  return Promise.all(
    (files ?? (await ownComponents())).map(async (file) => ({
      file,
      name: path.basename(file, ".tsx"),
      parts: await Promise.all(
        [file, file.replace(/\.tsx$/, "-client.tsx")]
          .filter((part) => existsSync(path.join(root, part)))
          .map(async (part) => ({
            file: part,
            source: await readFile(path.join(root, part), "utf8"),
          }))
      ),
    }))
  )
}

/**
 * Every file of code that is ours alone, under `root`: our own components
 * with their client parts, and the files of `src/hooks` and `src/lib` that
 * `upstream/base/hooks` and `upstream/base/lib` have no file of the same name
 * for. Sorted by path.
 */
export async function ownCodeFiles(
  root: string = packageDir
): Promise<{ file: string; source: string }[]> {
  const components = await ownSources(
    await ownComponents(
      path.join(root, "src/components"),
      path.join(root, "upstream/base/ui")
    ),
    root
  )
  const files = components.flatMap(({ parts }) => parts.map((p) => p.file))
  for (const [folder, pattern] of [
    ["hooks", /\.ts$/],
    ["lib", /\.tsx?$/],
  ] as const) {
    const upstream = new Set(
      await readdir(path.join(root, "upstream/base", folder))
    )
    for (const name of await readdir(path.join(root, "src", folder))) {
      if (!pattern.test(name) || upstream.has(name)) continue
      if (
        /\.(?:test|stories|browser\.test|examples|type-test)\.tsx?$/.test(name)
      )
        continue
      files.push(`src/${folder}/${name}`)
    }
  }
  return Promise.all(
    sorted(files).map(async (file) => ({
      file,
      source: await readFile(path.join(root, file), "utf8"),
    }))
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
 * The string literals a `data-slot={…}` can set: all of those in the braces
 * but the ones compared with, as in `{side === "end" ? "a" : "b"}`.
 */
function bracedSlotValues(source: string): string[] {
  return [...source.matchAll(/(?<![\w[-])data-slot=\{/g)].flatMap((match) => {
    const open = match.index + match[0].length - 1
    let depth = 0
    let end = open
    for (; end < source.length; end++) {
      if (source[end] === "{") depth++
      else if (source[end] === "}" && --depth === 0) break
    }
    const expression = source
      .slice(open, end)
      .replace(/[!=]==?\s*(["'`])[^"'`]*\1/g, "")
      .replace(/(["'`])[^"'`]*\1\s*[!=]==?/g, "")
    return [...expression.matchAll(/"([^"]*)"|'([^']*)'|`([^`$]*)`/g)].map(
      (literal) => literal.slice(1).find((value) => value !== undefined)!
    )
  })
}

/**
 * The literal `data-slot` values a source sets: as a JSX attribute
 * (`data-slot="x"` or `data-slot={…}`), an object key (`"data-slot": "x"`) or
 * useRender's `state: { slot: "x" }`. A selector such as `[data-slot="x"]`
 * reads a slot and does not set one (see `slotReads`).
 */
function slotValues(source: string): string[] {
  const written = [
    ...source.matchAll(
      /(?<![\w[-])data-slot=(?:"([^"]*)"|'([^']*)')|["']data-slot["']\s*:\s*(?:"([^"]*)"|'([^']*)')|(?<![\w$.-])slot:\s*(?:"([^"]*)"|'([^']*)')/g
    ),
  ].map((match) => match.slice(1).find((value) => value !== undefined)!)
  return [...written, ...bracedSlotValues(source)]
}

/**
 * The `data-slot` values a source reads: in a selector (`[data-slot=x]`,
 * `[data-slot="x"]`, `[data-slot='x']`, the same with escaped quotes inside
 * a string, and the operators `~=`, `|=`, `^=`, `$=` and `*=`), a class under
 * Tailwind's `data-[slot=x]` variant (`has-data-[slot=x]:…`,
 * `*:data-[slot=x]:…`), or a comparison of the attribute with a literal
 * (`getAttribute("data-slot") === "x"`, `dataset.slot === "x"`). It reads
 * comments and strings too.
 */
export function slotReads(source: string): string[] {
  const value = String.raw`(?:\\?"([^"\\\]]*)\\?"|\\?'([^'\\\]]*)\\?'|([^\]"'\\\s]+))`
  const selector = new RegExp(
    String.raw`\[data-slot[~|^$*]?=${value}\]|data-\[slot[~|^$*]?=${value}\]`,
    "g"
  )
  const literal = String.raw`(?:"([^"]*)"|'([^']*)')`
  const attribute = String.raw`(?:getAttribute\(\s*["']data-slot["']\s*\)|dataset(?:\.slot|\[\s*["']slot["']\s*\]))`
  const compared = new RegExp(
    String.raw`${attribute}\s*[!=]==?\s*${literal}|${literal}\s*[!=]==?\s*[\w$.?]*${attribute}`,
    "g"
  )
  return [
    ...[...source.matchAll(selector)].map((match) =>
      match.slice(1).find((found) => found !== undefined)
    ),
    ...[...source.matchAll(compared)].map((match) =>
      match.slice(1).find((found) => found !== undefined)
    ),
  ].filter((found): found is string => found !== undefined)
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

/**
 * The `data-slot`s of upstream parts that our own components put on an
 * element without a reason in `allowed` (by component file, which covers its
 * client part), and the entries of `allowed` that nothing needs.
 */
export function borrowedSlotProblems(
  components: OwnSource[],
  upstreamSlots: ReadonlySet<string>,
  allowed: Record<string, Record<string, string>>
): string[] {
  const problems: string[] = []
  const used = new Set<string>()
  for (const { file, parts } of components) {
    for (const part of parts) {
      for (const slot of new Set(slotValues(part.source))) {
        if (!upstreamSlots.has(slot)) continue
        const reason = allowed[file]?.[slot]
        if (reason === undefined) {
          problems.push(`${part.file}: data-slot ${slot} is an upstream part's`)
          continue
        }
        used.add(`${file} ${slot}`)
      }
    }
  }
  for (const [file, slots] of Object.entries(allowed)) {
    for (const [slot, reason] of Object.entries(slots)) {
      if (!used.has(`${file} ${slot}`)) {
        problems.push(`${file}: data-slot ${slot} is allowed but not set`)
      } else if (!reason.trim()) {
        problems.push(`${file}: data-slot ${slot} is allowed without a reason`)
      }
    }
  }
  return problems
}

/**
 * The `data-slot`s of upstream parts that our own code reads without a reason
 * in `allowed` (by file), and the entries of `allowed` that nothing needs.
 */
export function readSlotProblems(
  files: { file: string; source: string }[],
  upstreamSlots: ReadonlySet<string>,
  allowed: Record<string, Record<string, string>>
): string[] {
  const problems: string[] = []
  const used = new Set<string>()
  for (const { file, source } of files) {
    for (const slot of new Set(slotReads(source))) {
      if (!upstreamSlots.has(slot)) continue
      if (allowed[file]?.[slot] === undefined) {
        problems.push(
          `${file}: reads upstream's data-slot ${slot} without a reason`
        )
        continue
      }
      used.add(`${file} ${slot}`)
    }
  }
  for (const [file, slots] of Object.entries(allowed)) {
    for (const [slot, reason] of Object.entries(slots)) {
      if (!used.has(`${file} ${slot}`)) {
        problems.push(
          `${file}: reading data-slot ${slot} is allowed but not done`
        )
      } else if (!reason.trim()) {
        problems.push(
          `${file}: reading data-slot ${slot} is allowed without a reason`
        )
      }
    }
  }
  return problems
}
