// Formats source text with the repo's oxfmt config (.oxfmtrc.json), the same
// formatting `pnpm format` gives src/: imports and Tailwind classes sorted.
// The registry build formats the files it ships with it, and
// compare-upstream formats both sides with it before comparing.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { format, type FormatConfig } from "oxfmt"

const repoDir = path.resolve(import.meta.dirname, "../../..")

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

/**
 * Formats `source` as the file `filename` (its extension picks the parser:
 * .ts or .tsx). Throws when oxfmt cannot parse it.
 */
export async function formatSource(
  filename: string,
  source: string
): Promise<string> {
  const result = await format(filename, source, await repoFormatConfig())
  if (result.errors.length > 0) {
    throw new Error(
      `oxfmt could not format ${filename}: ${result.errors[0]!.message}`
    )
  }
  return result.code
}
