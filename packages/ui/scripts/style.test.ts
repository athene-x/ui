import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import {
  buildStyleMap,
  findUnruledNames,
  loadStyleMap,
  loadUpstreamStyleMap,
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

type OverlayNames = {
  /** Upstream's rule for the content, such as `cn-dialog-content`. */
  content: string
  /** Upstream's rule for the footer, such as `cn-dialog-footer`. */
  footer: string
  /** Our rule for `spacing="sm"`, such as `cn-dialog-content-spacing-sm`. */
  spacing: string
  /** The footer's `data-slot`, such as `dialog-footer`. */
  footerSlot: string
}

type SpacingStep = {
  style: StyleName
  /** Upstream's padding on the content, as in `p-<n>`. */
  n: number
  /** The step below it, which `spacing="sm"` uses. */
  m: number
  /** Our rule's classes, from the merged style map. */
  classes: string[]
  map: Record<string, string>
}

/**
 * Checks that an overlay's `spacing="sm"` rule is one step under upstream's
 * padding in every style: `p-<m>` on the content, and every `-mx`, `-mb` and
 * `p` of upstream's footer rule set to `m` through the footer's slot. `extra`
 * adds checks of a test's own for each style. Returns the problems found.
 */
async function overlaySpacingProblems(
  names: OverlayNames,
  extra?: (step: SpacingStep) => string[]
): Promise<string[]> {
  const problems: string[] = []
  for (const style of STYLES) {
    const upstreamMap = await loadUpstreamStyleMap(style)
    const map = await loadStyleMap(style)
    const padding = /(?:^|\s)p-(\d+)(?=\s|$)/.exec(
      upstreamMap[names.content] ?? ""
    )
    if (!padding) {
      problems.push(`${style}: upstream's ${names.content} has no p-<n>`)
      continue
    }
    const n = Number(padding[1])
    const m = stepBelow(n)
    const classes = (map[names.spacing] ?? "").split(/\s+/)
    if (!classes.includes(`p-${m}`)) problems.push(`${style}: p-${m} missing`)

    const footer = upstreamMap[names.footer] ?? ""
    for (const [, utility] of footer.matchAll(
      /(?:^|\s)(-mx|-mb|p)-\d+(?=\s|$)/g
    )) {
      const want = `**:data-[slot=${names.footerSlot}]:${utility}-${m}`
      if (!classes.includes(want)) problems.push(`${style}: ${want} missing`)
    }
    problems.push(...(extra?.({ style, n, m, classes, map }) ?? []))
  }
  return problems
}

test("alert dialog spacing is one step under upstream's padding", async () => {
  const problems = await overlaySpacingProblems(
    {
      content: "cn-alert-dialog-content",
      footer: "cn-alert-dialog-footer",
      spacing: "cn-alert-dialog-content-spacing-sm",
      footerSlot: "alert-dialog-footer",
    },
    ({ style, map }) =>
      map["cn-alert-dialog-media-variant-destructive"]?.trim()
        ? []
        : [`${style}: cn-alert-dialog-media-variant-destructive`]
  )
  assert.deepEqual(problems, [])
})

test("dialog spacing is one step under upstream's padding", async () => {
  const problems = await overlaySpacingProblems(
    {
      content: "cn-dialog-content",
      footer: "cn-dialog-footer",
      spacing: "cn-dialog-content-spacing-sm",
      footerSlot: "dialog-footer",
    },
    ({ style, n, m, classes, map }) => {
      const found: string[] = []
      // The body reaches the content's edges by the content's padding, and
      // follows it under `spacing="sm"`.
      const body = (map["cn-dialog-body"] ?? "").split(/\s+/)
      const own = `[--dialog-body-padding:--spacing(${n})]`
      if (!body.includes(own)) found.push(`${style}: cn-dialog-body ${own}`)
      const small = `**:data-[slot=dialog-body]:[--dialog-body-padding:--spacing(${m})]`
      if (!classes.includes(small)) found.push(`${style}: ${small} missing`)
      return found
    }
  )
  assert.deepEqual(problems, [])
})

/** The `focus-visible:ring-*` classes of a rule: width and colour. */
function focusRing(classes: string): { width?: string; color?: string } {
  const ring = classes
    .split(/\s+/)
    .filter((name) => name.startsWith("focus-visible:ring-"))
    .map((name) => name.slice("focus-visible:ring-".length))
    .filter((value) => value !== "inset")
  return {
    width: ring.find((value) => /^(\d+|\[\d+px\])$/.test(value)),
    color: ring.find((value) => !/^(\d+|\[\d+px\])$/.test(value)),
  }
}

test("the dialog body's focus ring is each style's button ring", async () => {
  const problems: string[] = []
  for (const style of STYLES) {
    const button = focusRing(
      (await loadUpstreamStyleMap(style))["cn-button"] ?? ""
    )
    const body = focusRing((await loadStyleMap(style))["cn-dialog-body"] ?? "")
    if (!body.width || !body.color) {
      problems.push(`${style}: cn-dialog-body has no ring width and colour`)
    } else if (body.width !== button.width || body.color !== button.color) {
      problems.push(
        `${style}: ring ${body.width} ${body.color}, upstream's button ${button.width} ${button.color}`
      )
    }
  }
  // The width and colour differ by style, so the component sets neither.
  const source = await readFile(
    path.resolve(import.meta.dirname, "../src/components/dialog.tsx"),
    "utf8"
  )
  const inComponent = Object.values(focusRing(source)).filter(Boolean)
  if (inComponent.length > 0) {
    problems.push(
      `dialog.tsx sets focus-visible:ring-${inComponent.join(", ")}`
    )
  }
  assert.deepEqual(problems, [])
})
