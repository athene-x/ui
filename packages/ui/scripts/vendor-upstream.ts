import { execFileSync } from "node:child_process"
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

import { exampleName } from "./examples.ts"
import {
  EXCLUDED_EXAMPLES,
  rawUrl,
  rewriteUpstreamImports,
  UPSTREAM_COMMIT,
  UPSTREAM_PATH,
  UPSTREAM_REPO,
  upstreamFiles,
} from "./upstream.ts"

const root = path.resolve(import.meta.dirname, "../upstream")
const src = path.resolve(import.meta.dirname, "../src")

// Upstream directory -> src directory. lib/utils.ts is ours already.
const SRC_MAP: { from: string; to: string; keep: (name: string) => boolean }[] =
  [
    { from: "base/ui", to: "components", keep: (n) => n.endsWith(".tsx") },
    {
      from: "base/hooks",
      to: "hooks",
      keep: (n) => n.endsWith(".ts") && n !== "_registry.ts",
    },
    {
      from: "base/lib",
      to: "lib",
      keep: (n) => n === "highlighter.tsx",
    },
    {
      from: "base/components",
      to: "internal",
      keep: (n) => n === "example.tsx",
    },
    {
      from: "base/examples",
      to: "examples",
      keep: (n) => n.endsWith("-example.tsx") && !EXCLUDED_EXAMPLES.has(n),
    },
  ]

// Writes upstream's files, imports rewritten and formatted, into `out`
// (src/ by default), replacing any file there with the same name: hand edits
// to those files are lost. UPSTREAM.md writes into separate trees instead and
// merges them into src/.
async function writeSrc(out: string) {
  const written: string[] = []
  const examples: string[] = []
  for (const { from, to, keep } of SRC_MAP) {
    const dir = path.join(root, from)
    for (const name of await readdir(dir)) {
      if (!keep(name)) continue
      const target = path.join(out, to, name)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(
        target,
        rewriteUpstreamImports(await readFile(path.join(dir, name), "utf8"))
      )
      written.push(target)
      if (to === "examples") examples.push(name)
    }
  }
  // The smoke suite (src/internal/smoke.test.tsx) renders every example
  // under its exampleName, and a11y-exceptions.ts keys exceptions by it, so
  // two files must not share one.
  const names = examples.map(exampleName)
  const shared = names.filter((name, index) => names.indexOf(name) !== index)
  if (shared.length > 0) {
    throw new Error(`examples share a name: ${shared.join(", ")}`)
  }
  execFileSync("pnpm", ["exec", "oxfmt", ...written], { stdio: "inherit" })
  console.log(`wrote ${written.length} files to ${out}`)
}

// --write-src writes into src/; --write-src=<dir> into <dir>, resolved from
// the current directory.
const writeSrcArg = process.argv.find(
  (arg) => arg === "--write-src" || arg.startsWith("--write-src=")
)
if (writeSrcArg !== undefined) {
  const dir = writeSrcArg.slice("--write-src=".length)
  await writeSrc(dir ? path.resolve(dir) : src)
  process.exit(0)
}

const files = await upstreamFiles()
await rm(root, { recursive: true, force: true })

for (const { from, to } of files) {
  const response = await fetch(rawUrl(from))
  if (!response.ok) {
    throw new Error(`GET ${rawUrl(from)} failed: ${response.status}`)
  }
  const target = path.join(root, to)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, await response.text())
}

await writeFile(
  path.join(root, "UPSTREAM.json"),
  `${JSON.stringify(
    {
      repo: UPSTREAM_REPO,
      commit: UPSTREAM_COMMIT,
      path: UPSTREAM_PATH,
      fetchedAt: new Date().toISOString(),
    },
    null,
    2
  )}\n`
)
console.log(`vendored ${files.length} files at ${UPSTREAM_COMMIT}`)
