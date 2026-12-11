import { execFileSync } from "node:child_process"
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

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

async function writeSrc() {
  const written: string[] = []
  for (const { from, to, keep } of SRC_MAP) {
    const dir = path.join(root, from)
    for (const name of await readdir(dir)) {
      if (!keep(name)) continue
      const target = path.join(src, to, name)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(
        target,
        rewriteUpstreamImports(await readFile(path.join(dir, name), "utf8"))
      )
      written.push(target)
    }
  }
  execFileSync("pnpm", ["exec", "oxfmt", ...written], { stdio: "inherit" })
  console.log(`wrote ${written.length} files to src`)
}

if (process.argv.includes("--write-src")) {
  await writeSrc()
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
