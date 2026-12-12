import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

const srcDir = path.resolve(import.meta.dirname, "..", "src")

async function files(pattern: string): Promise<string[]> {
  const found: string[] = []
  for await (const f of glob(pattern, { cwd: srcDir })) found.push(f)
  return found
}

test("only upstream.stories.tsx reads the a11y exceptions", async () => {
  const allowed = new Set([
    "examples/upstream.stories.tsx",
    "examples/a11y-exceptions.ts",
  ])
  const readers: string[] = []
  for (const f of [...(await files("**/*.ts")), ...(await files("**/*.tsx"))]) {
    const text = await readFile(path.join(srcDir, f), "utf8")
    if (text.includes("a11y-exceptions") && !allowed.has(f)) readers.push(f)
  }
  assert.deepEqual(readers, [])
})

test("our stories never turn an axe rule off", async () => {
  const offenders: string[] = []
  const stories = [
    ...(await files("components/**/*.stories.tsx")),
    ...(await files("internal/**/*.stories.tsx")),
  ]
  for (const f of stories) {
    const text = await readFile(path.join(srcDir, f), "utf8")
    if (
      /enabled:\s*false/.test(text) ||
      /a11y:\s*\{[^}]*(disable|test:\s*"(off|todo)")/.test(text)
    ) {
      offenders.push(f)
    }
  }
  assert.deepEqual(offenders, [])
})
