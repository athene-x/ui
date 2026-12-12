import assert from "node:assert/strict"
import { test } from "node:test"

import { compareItem, normalizeItemSource } from "./compare-upstream.ts"

const theirs = 'import { Button } from "@/registry/base-nova/ui/button"'
const ours = 'import { Button } from "@/components/athene-x/button"'

test("normalizeItemSource gives their import and ours the same result", async () => {
  const a = await normalizeItemSource(theirs, "nova")
  const b = await normalizeItemSource(ours, "nova")
  assert.equal(a, b)
  assert.equal(a, 'import { Button } from "@/ui/button"\n')
})

test("normalizeItemSource maps hooks and lib imports too", async () => {
  const a = await normalizeItemSource(
    'import { useIsMobile } from "@/registry/base-nova/hooks/use-mobile"',
    "nova"
  )
  const b = await normalizeItemSource(
    'import { useIsMobile } from "@/hooks/athene-x/use-mobile"',
    "nova"
  )
  assert.equal(a, b)
})

test("normalizeItemSource formats the way the repo does", async () => {
  const messy = "import {Button} from '@/registry/base-nova/ui/button';\n\n\n"
  assert.equal(
    await normalizeItemSource(messy, "nova"),
    'import { Button } from "@/ui/button"\n'
  )
})

test("normalizeItemSource leaves imports it does not know", async () => {
  const source = 'import { cn } from "cn"\n'
  assert.equal(await normalizeItemSource(source, "nova"), source)
})

const FILE = "src/components/thing.tsx"

test("differences of an item we changed are known", async () => {
  const ourItem = {
    registryDependencies: ["button", "badge"],
    dependencies: ["lucide-react"],
    files: [{ path: FILE, content: "export const a = 1\n" }],
  }
  const theirItem = {
    registryDependencies: ["button"],
    dependencies: [],
    files: [{ path: FILE, content: "export const a = 2\n" }],
  }
  const changed = await compareItem(
    "thing",
    ourItem,
    theirItem,
    "nova",
    new Set([FILE])
  )
  assert.equal(changed.equal, false)
  assert.equal(changed.differences.length, 3)
  assert.ok(changed.differences.every((difference) => difference.known))

  const unlisted = await compareItem(
    "thing",
    ourItem,
    theirItem,
    "nova",
    new Set()
  )
  assert.equal(unlisted.differences.length, 3)
  assert.ok(unlisted.differences.every((difference) => !difference.known))
})

test("a dependency upstream's item has and ours lacks is not known", async () => {
  const theirItem = {
    registryDependencies: ["button", "badge"],
    dependencies: ["@base-ui/react", "lucide-react"],
    files: [{ path: FILE, content: "export const a = 2\n" }],
  }
  const result = await compareItem(
    "thing",
    {
      registryDependencies: ["button"],
      dependencies: ["@base-ui/react@^1.9.0"],
      files: [{ path: FILE, content: "export const a = 1\n" }],
    },
    theirItem,
    "nova",
    new Set([FILE])
  )
  assert.deepEqual(
    result.differences
      .filter((difference) => !difference.known)
      .map((difference) => difference.what),
    [
      "dependencies: ours lacks [lucide-react]",
      "registryDependencies: ours lacks [badge]",
    ]
  )
  // The content and the lists themselves still differ on purpose.
  assert.equal(
    result.differences.filter((difference) => difference.known).length,
    3
  )
})

test("what ours moved into its <name>-client item is not lacking", async () => {
  const theirItem = {
    registryDependencies: ["badge"],
    dependencies: ["@base-ui/react", "lucide-react"],
    files: [{ path: FILE, content: "export const a = 2\n" }],
  }
  const ourItem = {
    registryDependencies: [
      "https://athene-x.github.io/ui/r/base-nova/thing-client.json",
    ],
    dependencies: ["cn"],
    files: [{ path: FILE, content: "export const a = 1\n" }],
  }
  const client = {
    registryDependencies: [
      "https://athene-x.github.io/ui/r/base-nova/badge.json",
    ],
    dependencies: ["@base-ui/react@^1.9.0"],
    files: [{ path: "src/components/thing-client.tsx", content: "" }],
  }
  const unknown = async (clientItem?: typeof client) =>
    (
      await compareItem(
        "thing",
        ourItem,
        theirItem,
        "nova",
        new Set([FILE]),
        clientItem
      )
    ).differences
      .filter((difference) => !difference.known)
      .map((difference) => difference.what)
  // The client part brings @base-ui/react and badge; lucide-react is lacking.
  assert.deepEqual(await unknown(client), [
    "dependencies: ours lacks [lucide-react]",
  ])
  // Without the client item, both are lacking.
  assert.deepEqual(await unknown(), [
    "dependencies: ours lacks [@base-ui/react,lucide-react]",
    "registryDependencies: ours lacks [badge]",
  ])
})
