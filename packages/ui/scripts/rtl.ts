// Finds the classes an rtl install left physical (pl-2 where the CLI would
// write ps-2). The CLI's rtl transform reads only cva(), a JSX className and a
// mergeProps object literal, so a class written anywhere else is left as it is
// without a word.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { transformDirection } from "shadcn/utils"

import { loadUpstreamStyleMap, styleSource, type StyleName } from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

/** A double-quoted string that can hold a class name. */
const stringLiteral = /"(?:[^"\\\n]|\\.)*"/g
const hasClass = /[a-z\]]-|cn-rtl-flip/

/**
 * The logical classes missing for the source's strings. Each string is handed
 * to the CLI's transform as the base of a cva(), where it always reads it;
 * whatever it then adds, the source did not have.
 */
async function missingClasses(
  source: string,
  style: StyleName
): Promise<string[]> {
  const literals = (source.match(stringLiteral) ?? []).filter((literal) =>
    hasClass.test(literal)
  )
  const probe = literals.map((literal) => `cva(${literal})`).join("\n")
  const converted = await transformDirection(probe, true, {
    style: `base-${style}`,
  })
  const results = converted.match(stringLiteral) ?? []
  if (results.length !== literals.length) {
    throw new Error("The rtl probe lost count of its strings")
  }
  return literals.flatMap((literal, index) => {
    const had = new Set(literal.slice(1, -1).split(" "))
    return results[index]!.slice(1, -1)
      .split(" ")
      .filter((name) => !had.has(name))
  })
}

/** What upstream's own file, installed the same way, leaves physical. */
async function upstreamMissing(
  file: string,
  style: StyleName
): Promise<string[]> {
  let source: string
  try {
    source = await readFile(
      path.join(packageDir, "upstream/base/ui", file),
      "utf8"
    )
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
  const styled = await styleSource(source, await loadUpstreamStyleMap(style))
  return missingClasses(
    await transformDirection(styled, true, { style: `base-${style}` }),
    style
  )
}

/**
 * The classes an installed component should have had converted, and did not:
 * those missing beyond the ones upstream's file of the same name also misses.
 */
export async function rtlLeftovers(
  file: string,
  installed: string,
  style: StyleName
): Promise<string[]> {
  const allowed = await upstreamMissing(file, style)
  return (await missingClasses(installed, style)).filter((name) => {
    const index = allowed.indexOf(name)
    if (index === -1) return true
    allowed.splice(index, 1)
    return false
  })
}
