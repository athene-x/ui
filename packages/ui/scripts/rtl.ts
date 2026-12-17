// Finds the classes an rtl install left physical (pl-2 where the CLI would
// write ps-2). The CLI's rtl transform reads only cva(), a JSX className and a
// mergeProps object literal, so a class written anywhere else is left as it is
// without a word.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { transformDirection } from "shadcn/utils"
import { parseSync } from "vite"

import type { RegistryItem } from "./registry-items.ts"
import { loadUpstreamStyleMap, styleSource, type StyleName } from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

const hasClass = /[a-z\]]-|cn-rtl-flip/

/** The folder of upstream/base that holds a file's original. */
export type RtlKind = "ui" | "hooks" | "lib"

/**
 * Every string of a source file, and every static piece of its template
 * literals. A parser finds them, so a quote in a comment or in JSX text cannot
 * hide the string after it.
 */
function strings(file: string, source: string): string[] {
  const { program, errors } = parseSync(file, source)
  if (errors.length > 0) {
    throw new Error(`${file} does not parse: ${errors[0]!.message}`)
  }
  const found: string[] = []
  const walk = (node: unknown) => {
    if (typeof node !== "object" || node === null) return
    const { type, value } = node as { type?: string; value?: unknown }
    if (type === "Literal" && typeof value === "string") {
      found.push(value)
    } else if (type === "TemplateElement") {
      const { cooked, raw } = value as { cooked: string | null; raw: string }
      found.push(cooked ?? raw)
    } else {
      Object.values(node).forEach(walk)
    }
  }
  walk(program)
  return found
}

/**
 * The logical classes missing for the source's strings. Each string is handed
 * to the CLI's transform as the base of a cva(), where it always reads it;
 * whatever it then adds, the source did not have.
 */
async function missingClasses(
  file: string,
  source: string,
  style: StyleName
): Promise<string[]> {
  const pieces = strings(file, source)
    .filter((piece) => hasClass.test(piece))
    .map((piece) => piece.trim().split(/\s+/).join(" "))
  const probe = pieces
    .map((piece) => `cva(${JSON.stringify(piece)})`)
    .join("\n")
  const converted = await transformDirection(probe, true, {
    style: `base-${style}`,
  })
  const results = strings("probe.ts", converted)
  if (results.length !== pieces.length) {
    throw new Error("The rtl probe lost count of its strings")
  }
  return pieces.flatMap((piece, index) => {
    // The transform drops a slash that no opacity follows, as in a path.
    const had = new Set(
      piece.split(" ").flatMap((name) => [name, name.replace(/\/$/, "")])
    )
    return results[index]!.split(" ").filter((name) => !had.has(name))
  })
}

/** What upstream's own file, installed the same way, leaves physical. */
async function upstreamMissing(
  kind: RtlKind,
  file: string,
  style: StyleName
): Promise<string[]> {
  let source: string
  try {
    source = await readFile(
      path.join(packageDir, "upstream/base", kind, file),
      "utf8"
    )
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
  // The build writes style classes into .tsx files only.
  const styled = file.endsWith(".tsx")
    ? await styleSource(source, await loadUpstreamStyleMap(style))
    : source
  return missingClasses(
    file,
    await transformDirection(styled, true, { style: `base-${style}` }),
    style
  )
}

/**
 * The classes an installed file should have had converted, and did not: those
 * missing beyond the ones upstream's file of the same kind and name also
 * misses.
 */
export async function rtlLeftovers(
  kind: RtlKind,
  file: string,
  installed: string,
  style: StyleName
): Promise<string[]> {
  const allowed = await upstreamMissing(kind, file, style)
  return (await missingClasses(file, installed, style)).filter((name) => {
    const index = allowed.indexOf(name)
    if (index === -1) return true
    allowed.splice(index, 1)
    return false
  })
}

/** The source files a built item installs, with the kind of each. */
export function rtlFiles(
  item: RegistryItem
): { kind: RtlKind; file: string; content: string }[] {
  return (item.files ?? []).flatMap((entry) => {
    const match = /(?:^|\/)(components|hooks|lib)\/([^/]+\.tsx?)$/.exec(
      entry.path
    )
    if (!match) return []
    if (entry.content === undefined) {
      throw new Error(`${entry.path} of ${item.name} has no content`)
    }
    const folder = match[1] as "components" | "hooks" | "lib"
    return [
      {
        kind: folder === "components" ? "ui" : folder,
        file: match[2]!,
        content: entry.content,
      },
    ]
  })
}
