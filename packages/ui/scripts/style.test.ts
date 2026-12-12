import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import {
  buildStyleMap,
  findUnruledNames,
  loadStyleMap,
  STYLES,
  styleSource,
  type StyleName,
} from "./style.ts"

const upstream = `.style-x {
  .cn-a { @apply p-2; }
  .cn-b { @apply text-sm; }
}`
const ours = `.style-x {
  .cn-b { @apply text-lg; }
  .cn-c { @apply bg-brand; }
}`

test("buildStyleMap lets our rule replace an upstream rule, without mixing", () => {
  assert.deepEqual(buildStyleMap(upstream, ours), {
    "cn-a": "p-2",
    "cn-b": "text-lg",
    "cn-c": "bg-brand",
  })
})

test("styleSource inlines rules and keeps the names the CLI resolves", async () => {
  const out = await styleSource(
    'const c = <div className={cn("cn-a cn-menu-target flex")} />',
    buildStyleMap(upstream)
  )
  assert.match(out, /p-2/)
  assert.match(out, /cn-menu-target/)
  assert.doesNotMatch(out, /cn-a\b/)
})

test("STYLES lists every upstream style sheet", async () => {
  const files = await readdir(
    path.resolve(import.meta.dirname, "../upstream/styles")
  )
  assert.deepEqual(new Set(files), new Set(STYLES.map((s) => `style-${s}.css`)))
})

const maps = Object.fromEntries(
  STYLES.map((s) => [s, { "cn-known": "p-1" }])
) as unknown as Record<StyleName, Record<string, string>>

test("findUnruledNames reports a new name without a rule, with its style", () => {
  const result = findUnruledNames({
    sources: ['cn("cn-known cn-new")'],
    upstreamSources: [],
    maps: { ...maps, nova: { "cn-known": "p-1", "cn-new": "p-2" } },
  })
  assert.deepEqual(
    result,
    STYLES.filter((s) => s !== "nova").map((style) => ({
      style,
      name: "cn-new",
    }))
  )
})

test("findUnruledNames ignores names that upstream sources already use", () => {
  assert.deepEqual(
    findUnruledNames({
      sources: ['cn("cn-empty")'],
      upstreamSources: ['cn("cn-empty")'],
      maps,
    }),
    []
  )
})

test("findUnruledNames ignores the names the CLI resolves", () => {
  assert.deepEqual(
    findUnruledNames({
      sources: ['cn("cn-menu-target cn-rtl-flip cn-font-heading")'],
      upstreamSources: [],
      maps,
    }),
    []
  )
})

test("our button variants exist in every style", async () => {
  const empty: string[] = []
  for (const style of STYLES) {
    const map = await loadStyleMap(style)
    for (const name of [
      "cn-button-variant-brand",
      "cn-button-variant-success",
      "cn-button-variant-warning",
    ]) {
      if (!map[name]?.trim()) empty.push(`${style}: ${name}`)
    }
  }
  assert.deepEqual(empty, [])
})

test("our badge names exist in every style", async () => {
  const empty: string[] = []
  for (const style of STYLES) {
    const map = await loadStyleMap(style)
    for (const name of [
      "cn-badge-color-brand",
      "cn-badge-color-success",
      "cn-badge-color-warning",
      "cn-badge-color-destructive",
      "cn-badge-appearance-soft",
      "cn-badge-appearance-solid",
      "cn-badge-appearance-outline",
      "cn-badge-size-sm",
    ]) {
      if (!map[name]?.trim()) empty.push(`${style}: ${name}`)
    }
  }
  assert.deepEqual(empty, [])
})

const SPACING_STEPS = [2, 3, 4, 6, 8]

function stepBelow(n: number): number {
  const index = SPACING_STEPS.indexOf(n)
  assert.ok(index > 0, `${n} has no step below it in ${SPACING_STEPS}`)
  return SPACING_STEPS[index - 1]!
}

test("alert dialog spacing is one step under upstream's padding", async () => {
  const problems: string[] = []
  for (const style of STYLES) {
    const upstreamMap = buildStyleMap(
      await readFile(
        path.resolve(
          import.meta.dirname,
          `../upstream/styles/style-${style}.css`
        ),
        "utf8"
      )
    )
    const map = await loadStyleMap(style)
    const spacing = map["cn-alert-dialog-content-spacing-sm"] ?? ""
    const padding = /(?:^|\s)p-(\d+)(?=\s|$)/.exec(
      upstreamMap["cn-alert-dialog-content"] ?? ""
    )
    if (!padding) {
      problems.push(`${style}: upstream's content rule has no p-<n>`)
      continue
    }
    const m = stepBelow(Number(padding[1]))
    const classes = spacing.split(/\s+/)
    if (!classes.includes(`p-${m}`)) problems.push(`${style}: p-${m} missing`)

    const footer = upstreamMap["cn-alert-dialog-footer"] ?? ""
    for (const [, utility, n] of footer.matchAll(
      /(?:^|\s)(-mx|-mb|p)-(\d+)(?=\s|$)/g
    )) {
      const want = `**:data-[slot=alert-dialog-footer]:${utility}-${stepBelow(Number(n))}`
      if (!classes.includes(want)) problems.push(`${style}: ${want} missing`)
    }
    if (!map["cn-alert-dialog-media-variant-destructive"]?.trim()) {
      problems.push(`${style}: cn-alert-dialog-media-variant-destructive`)
    }
  }
  assert.deepEqual(problems, [])
})
