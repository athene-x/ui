import { mkdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"

import {
  rawUrl,
  UPSTREAM_COMMIT,
  UPSTREAM_PATH,
  UPSTREAM_REPO,
  upstreamFiles,
} from "./upstream.ts"

const root = path.resolve(import.meta.dirname, "../upstream")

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
