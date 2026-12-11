import assert from "node:assert/strict"
import { test } from "node:test"

import { normalizeItemSource } from "./compare-upstream.ts"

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
