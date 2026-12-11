import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"

import { CLI_NAMES, STYLES } from "./style.ts"

let out = ""

async function readJson(file: string) {
  return JSON.parse(await readFile(path.join(out, file), "utf8"))
}

before(async () => {
  out = await mkdtemp(path.join(tmpdir(), "athene-registry-test-"))
  execFileSync("node", ["scripts/build-registry.ts"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: {
      ...process.env,
      REGISTRY_URL: "https://example.test/r",
      REGISTRY_OUT: out,
    },
    stdio: "pipe",
  })
})

after(async () => {
  await rm(out, { recursive: true, force: true })
})

test("writes every item for every style, and radix copies", async () => {
  for (const style of STYLES) {
    const button = await readJson(`base-${style}/button.json`)
    assert.deepEqual(await readJson(`radix-${style}/button.json`), button)
  }
  assert.equal(existsSync(path.join(out, "button.json")), false)
})

test("styles differ and resolve every cn- name", async () => {
  const nova = (await readJson("base-nova/button.json")).files[0].content
  const lyra = (await readJson("base-lyra/button.json")).files[0].content
  assert.match(nova, /rounded-lg/)
  assert.match(lyra, /rounded-none/)
  for (const name of nova.match(/\bcn-[a-z0-9-]+/g) ?? []) {
    assert.ok(CLI_NAMES.has(name), name)
  }
})

test("links dependencies inside the same style", async () => {
  const dialog = await readJson("base-maia/dialog.json")
  assert.ok(
    dialog.registryDependencies.includes(
      "https://example.test/r/base-maia/button.json"
    )
  )
  assert.match(
    dialog.files[0].content,
    /from "@\/components\/athene-x\/button"/
  )
  assert.match(
    dialog.files[0].content,
    /from "@\/app\/\(create\)\/components\/icon-placeholder"/
  )
})

test("ui items depend on tokens, and the index lists every item", async () => {
  const button = await readJson("base-vega/button.json")
  assert.ok(
    button.registryDependencies.includes(
      "https://example.test/r/base-vega/tokens.json"
    )
  )
  assert.equal((await readJson("base-vega/tokens.json")).name, "tokens")
  const index = await readJson("registry.json")
  assert.ok(
    index.items.some((item: { name: string }) => item.name === "tokens")
  )
  assert.ok(
    index.items.some((item: { name: string }) => item.name === "button")
  )
})

test("tokens puts its defaults under :where() selectors, dark after light", async () => {
  const { css } = await readJson("base-nova/tokens.json")
  // The CLI merges into an existing rule with the same selector, so plain
  // :root or .dark would replace a project's own values in @layer base.
  assert.deepEqual(Object.keys(css["@layer base"]), [
    ":where(:root)",
    ":where(.dark)",
  ])
  assert.ok(css["@layer base"][":where(.dark)"]["--primary"])
})

test("tokens installs base-ui and cva, but not an icon package", async () => {
  const { dependencies } = await readJson("base-nova/tokens.json")
  assert.ok(dependencies.includes("@base-ui/react"))
  assert.ok(dependencies.includes("class-variance-authority"))
  assert.ok(!dependencies.includes("lucide-react"))
  assert.equal(new Set(dependencies).size, dependencies.length)
})
