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
  styleClassName,
  styleMarkerCss,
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

// Upstream's examples (and one of ours) carry per-style classes such as
// `style-lyra:rounded-none`. No Tailwind or shadcn sheet defines those
// variants: styleMarkerCss emits the one of the style being built and the
// page puts its class on <html>. A class of a style styleMarkerCss does not
// emit, or a page without the class, would leave it dead in every style.
test("every style-<name>: class in src is a variant styleMarkerCss emits, and the pages turn it on", async () => {
  const srcDir = path.resolve(import.meta.dirname, "../src")
  const names = new Set<string>()
  for (const entry of await readdir(srcDir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !/\.(tsx?|css)$/.test(entry.name)) continue
    const source = await readFile(
      path.join(entry.parentPath, entry.name),
      "utf8"
    )
    for (const match of source.matchAll(/(?<![\w-])style-([a-z0-9]+):/g)) {
      names.add(match[1]!)
    }
  }
  assert.ok(names.size > 0, "found no style-<name>: class; is the scan broken?")
  const missing = [...names].filter((name) => {
    const style = name as StyleName
    if (!STYLES.includes(style)) return true
    return !styleMarkerCss(style, {}).includes(
      `@custom-variant ${styleClassName(style)} (&:where(.${styleClassName(style)} *));`
    )
  })
  assert.deepEqual(
    missing,
    [],
    "style-<name>: classes no build emits a variant for"
  )

  const testTsx = await readFile(path.join(srcDir, "internal/test.tsx"), "utf8")
  assert.match(
    testTsx,
    /document\.documentElement\.classList\.add\(`style-\$\{__ATHENE_STYLE__\}`\)/,
    "src/internal/test.tsx must put style-<style> on <html>"
  )
  const layout = await readFile(
    path.resolve(import.meta.dirname, "../../../apps/web/src/app/layout.tsx"),
    "utf8"
  )
  assert.match(
    layout,
    /`style-\$\{process\.env\.ATHENE_STYLE\}`/,
    "apps/web's root layout must put style-<style> on <html>"
  )
})

test("styleMarkerCss emits the variant of its own style only", () => {
  const css = styleMarkerCss("lyra", { "cn-a": "p-2 rounded-none" })
  assert.ok(css.includes('@source inline("p-2 rounded-none");'))
  assert.ok(
    css.includes("@custom-variant style-lyra (&:where(.style-lyra *));")
  )
  assert.doesNotMatch(css, /style-nova/)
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

test("findUnruledNames reports a new name whose rule has no class", () => {
  const empty = Object.fromEntries(
    STYLES.map((s) => [
      s,
      { "cn-known": "p-1", "cn-new": s === "nova" ? "  " : "p-2" },
    ])
  ) as unknown as Record<StyleName, Record<string, string>>
  assert.deepEqual(
    findUnruledNames({
      sources: ['cn("cn-known cn-new")'],
      upstreamSources: [],
      maps: empty,
    }),
    [{ style: "nova", name: "cn-new" }]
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

type DerivedRule = {
  /** Our rule, such as `cn-button-variant-brand`. */
  ours: string
  /** Upstream's rule it copies, such as `cn-button-variant-default`. */
  from: string
  /** The colour name in upstream's rule and the one ours uses instead. */
  colour: [string, string]
}

/**
 * Our colour variants that are upstream's rule with another colour. Badge's
 * colour rules are not among them: they set custom properties that the
 * appearance rules read, not a copy of an upstream variant.
 */
const DERIVED_RULES: readonly DerivedRule[] = [
  {
    ours: "cn-button-variant-brand",
    from: "cn-button-variant-default",
    colour: ["primary", "brand"],
  },
  {
    ours: "cn-button-variant-success",
    from: "cn-button-variant-destructive",
    colour: ["destructive", "success"],
  },
  {
    ours: "cn-button-variant-warning",
    from: "cn-button-variant-destructive",
    colour: ["destructive", "warning"],
  },
]

/**
 * Where a derived rule differs from upstream's on purpose, in every style:
 * the classes it leaves out of upstream's (after the colour is substituted),
 * the classes it adds, and why.
 */
const DERIVED_EXCEPTIONS: Record<
  string,
  { drop: string[]; add: string[]; why: string }
> = {
  "cn-button-variant-brand": {
    drop: ["hover:bg-brand/80"],
    add: ["hover:bg-brand/90"],
    why: "brand/80 over a white page leaves the text at 4.0:1 (measured in the browser, M2a fix wave); /90 is 5.0:1",
  },
  "cn-button-variant-success": {
    drop: [],
    add: [
      "hover:text-[color:color-mix(in_oklab,var(--success)_85%,var(--foreground))]",
    ],
    why: "success text on the hovered success/20 tint is 3.9:1; mixed 15% toward the foreground it is 5.0:1 (light) and 5.9:1 (dark)",
  },
  "cn-button-variant-warning": {
    drop: [],
    add: [
      "hover:text-[color:color-mix(in_oklab,var(--warning)_85%,var(--foreground))]",
    ],
    why: "warning text on the hovered warning/20 tint is 4.1:1; mixed 15% toward the foreground it is 5.3:1 (light) and 6.2:1 (dark)",
  },
}

function classSet(classes: string | undefined): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return (classes ?? "").split(/\s+/).filter(Boolean).sort()
}

/** How each derived rule differs from upstream's rule with its colour. */
function derivedRuleProblems(
  style: string,
  ourMap: Record<string, string>,
  upstreamMap: Record<string, string>,
  rules: readonly DerivedRule[] = DERIVED_RULES,
  exceptions: typeof DERIVED_EXCEPTIONS = DERIVED_EXCEPTIONS
): string[] {
  return rules.flatMap(({ ours: name, from, colour: [theirs, mine] }) => {
    const exception: { drop: string[]; add: string[] } = exceptions[name] ?? {
      drop: [],
      add: [],
    }
    const derived = classSet(
      (upstreamMap[from] ?? "").replace(
        new RegExp(`\\b${theirs}\\b`, "g"),
        mine
      )
    )
    const want = classSet(
      [
        ...derived.filter((c) => !exception.drop.includes(c)),
        ...exception.add,
      ].join(" ")
    )
    const have = classSet(ourMap[name])
    if (derived.length === 0) return [`${style}: upstream has no ${from}`]
    return [
      ...want.filter((c) => !have.includes(c)).map((c) => `missing ${c}`),
      ...have.filter((c) => !want.includes(c)).map((c) => `extra ${c}`),
    ].map((text) => `${style}: ${name}: ${text}`)
  })
}

test("derivedRuleProblems reports a class upstream's rule changed", () => {
  const rules = [DERIVED_RULES[0]!]
  const defaultRule = {
    "cn-button-variant-default": "bg-primary hover:bg-primary/80",
  }
  assert.deepEqual(
    derivedRuleProblems(
      "x",
      { "cn-button-variant-brand": "hover:bg-brand/80 bg-brand" },
      defaultRule,
      rules,
      {}
    ),
    []
  )
  assert.deepEqual(
    derivedRuleProblems(
      "x",
      { "cn-button-variant-brand": "bg-brand hover:bg-brand/80" },
      { "cn-button-variant-default": "bg-primary hover:bg-primary/90" },
      rules,
      {}
    ),
    [
      "x: cn-button-variant-brand: missing hover:bg-brand/90",
      "x: cn-button-variant-brand: extra hover:bg-brand/80",
    ]
  )
  // A named exception is the only difference allowed.
  assert.deepEqual(
    derivedRuleProblems(
      "x",
      { "cn-button-variant-brand": "bg-brand hover:bg-brand/90" },
      defaultRule,
      rules,
      {
        "cn-button-variant-brand": {
          drop: ["hover:bg-brand/80"],
          add: ["hover:bg-brand/90"],
          why: "test",
        },
      }
    ),
    []
  )
})

test("our derived colour variants are upstream's rule with the colour changed", async () => {
  const problems: string[] = []
  for (const style of STYLES) {
    problems.push(
      ...derivedRuleProblems(
        style,
        await loadStyleMap(style),
        await loadUpstreamStyleMap(style)
      )
    )
  }
  assert.deepEqual(problems, [])
})

/**
 * A height of ours checked against an upstream rule in the same style, read
 * from the first `h-<n>`, `size-<n>` or `min-h-<n>` of each rule (`<n>` in
 * spacing units). Two kinds of row: `same` names the upstream rule ours is
 * as high as, such as a control's `lg` beside `cn-button-size-lg`; `from`
 * with `plus` names the upstream rule ours is `plus` units higher than.
 * A height under a variant, such as upstream's
 * `data-[size=default]:h-8`, is read only with `oursVariant` or
 * `upstreamVariant` set to that variant (Global Constraints: ours uses a
 * variant as specific as upstream's).
 */
type SizeRule = {
  ours: string
  oursVariant?: string
  upstreamVariant?: string
} & ({ same: string } | { from: string; plus: number })

/** Each component task that adds a size adds its rows (plan M2b, size table). */
const SIZE_RULES: readonly SizeRule[] = [
  // Input `controlSize="lg"`: as high as the style's `Button size="lg"`.
  { ours: "cn-input-control-size-lg", same: "cn-button-size-lg" },
  // Toggle's icon sizes: as high as the text size beside them.
  { ours: "cn-toggle-size-icon", same: "cn-toggle-size-default" },
  { ours: "cn-toggle-size-icon-sm", same: "cn-toggle-size-sm" },
  { ours: "cn-toggle-size-icon-lg", same: "cn-toggle-size-lg" },
  // InputOTP `controlSize="lg"`: each slot is as high as `Button size="lg"`;
  // the name is on the container and sets the slot's size by selector.
  {
    ours: "cn-input-otp-control-size-lg",
    oursVariant: "**:data-[slot=input-otp-slot]:",
    same: "cn-button-size-lg",
  },
  // InputGroup `size="lg"`: as high as the style's `Button size="lg"`.
  { ours: "cn-input-group-size-lg", same: "cn-button-size-lg" },
  // NativeSelect `size="lg"`: as high as `Button size="lg"`.
  { ours: "cn-native-select-size-lg", same: "cn-button-size-lg" },
  // SelectTrigger `size="lg"`: as high as `Button size="lg"`.
  { ours: "cn-select-trigger-size-lg", same: "cn-button-size-lg" },
  // Checkbox `size="lg"`: one step over upstream's box.
  { ours: "cn-checkbox-size-lg", from: "cn-checkbox", plus: 1 },
  // RadioGroupItem `size="lg"`: one step over upstream's circle.
  { ours: "cn-radio-group-item-size-lg", from: "cn-radio-group-item", plus: 1 },
  // No row for Switch `size="lg"`: upstream's track heights are bracket
  // values (`data-[size=default]:h-[18.4px]`), which heightOf cannot read.
  // SwitchSizeInEveryStyle checks the sizes in the browser instead.
  // Slider `size="lg"`: the thumb is two steps and the track half a step more
  // than upstream's, set on the Control and reaching them by selector.
  {
    ours: "cn-slider-size-lg",
    oursVariant: "[&_[data-slot=slider-thumb]]:",
    from: "cn-slider-thumb",
    plus: 2,
  },
  {
    ours: "cn-slider-size-lg",
    oursVariant: "[&_[data-slot=slider-track]]:data-horizontal:",
    from: "cn-slider-track",
    upstreamVariant: "data-horizontal:",
    plus: 0.5,
  },
  // Menubar `size="lg"`: one step over upstream's bar.
  { ours: "cn-menubar-size-lg", from: "cn-menubar", plus: 1 },
  // ComboboxChips `size="lg"`: a minimum height as high as `Button size="lg"`.
  { ours: "cn-combobox-chips-size-lg", same: "cn-button-size-lg" },
  // Kbd `size="lg"`: one unit over upstream's cap (`min-w` is checked in
  // KbdSizeInEveryStyle; heightOf does not read it).
  { ours: "cn-kbd-size-lg", from: "cn-kbd", plus: 1 },
  // Progress `size="lg"`: one step over upstream's track.
  { ours: "cn-progress-track-size-lg", from: "cn-progress-track", plus: 1 },
  // TabsList `size="lg"`: one step over upstream's horizontal list.
  {
    ours: "cn-tabs-list-size-lg",
    oursVariant: "group-data-horizontal/tabs:",
    upstreamVariant: "group-data-horizontal/tabs:",
    from: "cn-tabs-list",
    plus: 1,
  },
]

/** The first `h-<n>`, `size-<n>` or `min-h-<n>` right under `variant`. */
function heightOf(
  classes: string | undefined,
  variant = ""
): number | undefined {
  for (const name of (classes ?? "").split(/\s+/)) {
    if (!name.startsWith(variant)) continue
    const height = /^(?:h|size|min-h)-(\d+(?:\.\d+)?)$/.exec(
      name.slice(variant.length)
    )
    if (height) return Number(height[1])
  }
  return undefined
}

/** Where each size rule's height differs from the one SIZE_RULES gives it. */
function sizeRuleProblems(
  style: string,
  ourMap: Record<string, string>,
  upstreamMap: Record<string, string>,
  rules: readonly SizeRule[] = SIZE_RULES
): string[] {
  return rules.flatMap((rule) => {
    const base = "same" in rule ? rule.same : rule.from
    const plus = "same" in rule ? 0 : rule.plus
    const mine = heightOf(ourMap[rule.ours], rule.oursVariant)
    const theirs = heightOf(upstreamMap[base], rule.upstreamVariant)
    const problems: string[] = []
    for (const [name, height] of [
      [rule.ours, mine],
      [base, theirs],
    ] as const) {
      if (height === undefined) {
        problems.push(`${style}: ${name} has no h-, size- or min-h- number`)
      }
    }
    if (mine === undefined || theirs === undefined) return problems
    if (mine === theirs + plus) return []
    return [
      "same" in rule
        ? `${style}: ${rule.ours}: height ${mine}, ${base}'s is ${theirs}`
        : `${style}: ${rule.ours}: height ${mine}, ${base}'s ${theirs} plus ${plus} is ${theirs + plus}`,
    ]
  })
}

const SIZE_FIXTURE = {
  "cn-button-size-lg": "h-9 gap-1.5 px-2.5",
  "cn-input": "h-8 w-full min-w-0",
}

test("sizeRuleProblems reports a height that is not as high as upstream's", () => {
  const upstreamMap = SIZE_FIXTURE
  const same: SizeRule[] = [
    { ours: "cn-control-size-lg", same: "cn-button-size-lg" },
  ]
  assert.deepEqual(
    sizeRuleProblems(
      "x",
      { "cn-control-size-lg": "h-9 px-3" },
      upstreamMap,
      same
    ),
    []
  )
  assert.deepEqual(
    sizeRuleProblems(
      "x",
      { "cn-control-size-lg": "h-10 px-3" },
      upstreamMap,
      same
    ),
    ["x: cn-control-size-lg: height 10, cn-button-size-lg's is 9"]
  )
})

test("sizeRuleProblems reports a height that is not upstream's plus the step", () => {
  const upstreamMap = SIZE_FIXTURE
  const plus: SizeRule[] = [
    { ours: "cn-area-size-lg", from: "cn-input", plus: 1 },
  ]
  assert.deepEqual(
    sizeRuleProblems("x", { "cn-area-size-lg": "min-h-9" }, upstreamMap, plus),
    []
  )
  assert.deepEqual(
    sizeRuleProblems("x", { "cn-area-size-lg": "min-h-10" }, upstreamMap, plus),
    ["x: cn-area-size-lg: height 10, cn-input's 8 plus 1 is 9"]
  )
})

test("sizeRuleProblems needs a height in both rules, under the variant given", () => {
  const upstreamMap = SIZE_FIXTURE
  const same: SizeRule[] = [
    { ours: "cn-control-size-lg", same: "cn-button-size-lg" },
  ]
  const plus: SizeRule[] = [
    { ours: "cn-area-size-lg", from: "cn-input", plus: 1 },
  ]
  // A missing rule or a height that is not a number is a problem, not a pass.
  assert.deepEqual(sizeRuleProblems("x", {}, upstreamMap, plus), [
    "x: cn-area-size-lg has no h-, size- or min-h- number",
  ])
  assert.deepEqual(
    sizeRuleProblems("x", { "cn-control-size-lg": "h-auto" }, {}, same),
    [
      "x: cn-control-size-lg has no h-, size- or min-h- number",
      "x: cn-button-size-lg has no h-, size- or min-h- number",
    ]
  )
  // Under a variant, only the height under that variant counts.
  const under: SizeRule[] = [
    {
      ours: "cn-trigger-size-lg",
      oursVariant: "data-[size=lg]:",
      same: "cn-button-size-lg",
    },
    {
      ours: "cn-trigger-size-lg",
      oursVariant: "data-[size=lg]:",
      from: "cn-trigger",
      upstreamVariant: "data-[size=default]:",
      plus: 1,
    },
  ]
  const trigger = {
    ...upstreamMap,
    "cn-trigger": "h-auto data-[size=default]:h-8 data-[size=sm]:h-7",
  }
  assert.deepEqual(
    sizeRuleProblems(
      "x",
      { "cn-trigger-size-lg": "h-7 data-[size=lg]:h-9" },
      trigger,
      under
    ),
    []
  )
  assert.deepEqual(
    sizeRuleProblems(
      "x",
      { "cn-trigger-size-lg": "h-9 data-[size=lg]:h-8" },
      trigger,
      under
    ),
    [
      "x: cn-trigger-size-lg: height 8, cn-button-size-lg's is 9",
      "x: cn-trigger-size-lg: height 8, cn-trigger's 8 plus 1 is 9",
    ]
  )
})

test("sizeRuleProblems reads heights under a variant and with decimals", () => {
  const tabs = "group-data-horizontal/tabs:"
  const upstreamMap = {
    "cn-tabs-list": `p-[3px] ${tabs}h-8`,
    "cn-track": "h-0.5 rounded-none",
    "cn-kbd": "h-5.5 w-fit min-w-5.5",
  }
  const rules: SizeRule[] = [
    {
      ours: "cn-tabs-list-size-lg",
      oursVariant: tabs,
      upstreamVariant: tabs,
      from: "cn-tabs-list",
      plus: 1,
    },
    { ours: "cn-track-size-lg", from: "cn-track", plus: 1 },
    { ours: "cn-kbd-size-lg", from: "cn-kbd", plus: 1 },
  ]
  assert.deepEqual(
    sizeRuleProblems(
      "x",
      {
        "cn-tabs-list-size-lg": `${tabs}h-9`,
        "cn-track-size-lg": "h-1.5",
        "cn-kbd-size-lg": "h-6.5 min-w-6.5",
      },
      upstreamMap,
      rules
    ),
    []
  )
  assert.deepEqual(
    sizeRuleProblems(
      "x",
      {
        // Outside the variant, the height is not read.
        "cn-tabs-list-size-lg": "h-9",
        "cn-track-size-lg": "h-1",
        "cn-kbd-size-lg": "h-6",
      },
      upstreamMap,
      rules
    ),
    [
      "x: cn-tabs-list-size-lg has no h-, size- or min-h- number",
      "x: cn-track-size-lg: height 1, cn-track's 0.5 plus 1 is 1.5",
      "x: cn-kbd-size-lg: height 6, cn-kbd's 5.5 plus 1 is 6.5",
    ]
  )
})

test("our sizes are the heights SIZE_RULES gives them", async () => {
  const problems: string[] = []
  for (const style of STYLES) {
    problems.push(
      ...sizeRuleProblems(
        style,
        await loadStyleMap(style),
        await loadUpstreamStyleMap(style)
      )
    )
  }
  assert.deepEqual(problems, [])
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
  const problems = await overlaySpacingProblems({
    content: "cn-alert-dialog-content",
    footer: "cn-alert-dialog-footer",
    spacing: "cn-alert-dialog-content-spacing-sm",
    footerSlot: "alert-dialog-footer",
  })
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

/**
 * The step each padding or gap takes under `spacing="sm"` (plan M2c, decision
 * C1; plan M2d, decision D1). A lookup, not a ladder: 3 and 2.5 both go to 2.
 */
const STEP_DOWN: Readonly<Record<string, string>> = {
  "12": "8",
  "8": "6",
  "6": "4",
  "4": "3",
  "3.5": "2.5",
  "3": "2",
  "2.5": "2",
  "2": "1.5",
  "1.5": "1",
  "1": "0.5",
}

/**
 * Each of `utilities` (`p`, `px`, `py`, `gap`) that `classes` sets without a variant,
 * one step down: `stepped("px-3 py-1.5", "px", "py")` is `px-2`, `py-1`.
 */
function stepped(classes: string, ...utilities: string[]): string[] {
  const names = classes.split(/\s+/)
  return utilities.flatMap((utility) =>
    names.flatMap((name) => {
      const value = new RegExp(`^${utility}-(\\d+(?:\\.\\d+)?)$`).exec(
        name
      )?.[1]
      if (value === undefined) return []
      const down = STEP_DOWN[value]
      assert.ok(down, `no step below ${name} in STEP_DOWN`)
      return [`${utility}-${down}`]
    })
  )
}

type SpacingRow = {
  /** Our rule, such as `cn-popover-content-spacing-sm`. */
  rule: string
  /** The upstream rule its values come from, such as `cn-popover-content`. */
  upstream: string
  /**
   * The classes our rule must contain, from upstream's classes in the same
   * style; none where upstream has no such value.
   */
  map: (upstreamClasses: string) => string[]
}

/**
 * The rows of a menu's `spacing="sm"` rule. It sits on the content and reaches
 * each kind of row by its data-slot, one step under that row's own padding and
 * `min-h-7` (plan M2c, decision C1).
 */
function menuRows(rule: string, slotPrefix: string): SpacingRow[] {
  return ["item", "checkbox-item", "radio-item", "sub-trigger"].map((kind) => ({
    rule,
    upstream: `cn-${slotPrefix}-${kind}`,
    map: (classes) =>
      [
        ...stepped(classes, "py"),
        // min-h is not a step of the table.
        ...(classes.split(/\s+/).includes("min-h-7") ? ["min-h-6"] : []),
      ].map((name) => `**:data-[slot=${slotPrefix}-${kind}]:${name}`),
  }))
}

/**
 * Each component task that adds a `-spacing-sm` rule adds its row (plan M2c,
 * decision C1). Overlays whose footer and body follow use
 * overlaySpacingProblems instead.
 */
const SPACING_ROWS: readonly SpacingRow[] = [
  {
    rule: "cn-questionnaire-spacing-sm",
    upstream: "cn-questionnaire",
    map: (classes) => stepped(classes, "gap"),
  },
  {
    rule: "cn-trace-spacing-sm",
    upstream: "cn-trace",
    map: (classes) => stepped(classes, "gap"),
  },
  {
    rule: "cn-alert-spacing-sm",
    upstream: "cn-alert",
    map: (classes) => stepped(classes, "px", "py"),
  },
  {
    rule: "cn-popover-content-spacing-sm",
    upstream: "cn-popover-content",
    map: (classes) => stepped(classes, "p"),
  },
  {
    rule: "cn-hover-card-content-spacing-sm",
    upstream: "cn-hover-card-content",
    map: (classes) => stepped(classes, "p"),
  },
  {
    rule: "cn-tooltip-content-spacing-sm",
    upstream: "cn-tooltip-content",
    map: (classes) => stepped(classes, "p", "px", "py"),
  },
  ...menuRows("cn-dropdown-menu-content-spacing-sm", "dropdown-menu"),
  ...menuRows("cn-context-menu-content-spacing-sm", "context-menu"),
  // MenubarContent is a DropdownMenuContent with rows of its own slots.
  ...menuRows("cn-dropdown-menu-content-spacing-sm", "menubar"),
  {
    rule: "cn-command-spacing-sm",
    upstream: "cn-command-item",
    map: (classes) =>
      [
        ...stepped(classes, "py"),
        ...(classes.split(/\s+/).includes("min-h-7") ? ["min-h-6"] : []),
      ].map((name) => `**:data-[slot=command-item]:${name}`),
  },
  // A sheet's content has no padding: the rule reaches the header and footer
  // by their slots, one step under their own padding, and the body, which
  // pads as the header does.
  ...(["header", "footer"] as const).map((part) => ({
    rule: "cn-sheet-content-spacing-sm",
    upstream: `cn-sheet-${part}`,
    map: (classes: string) =>
      stepped(classes, "p").map(
        (name) => `**:data-[slot=sheet-${part}]:${name}`
      ),
  })),
  {
    rule: "cn-sheet-content-spacing-sm",
    upstream: "cn-sheet-header",
    map: (classes) =>
      stepped(classes, "p").map(
        (name) =>
          `**:data-[slot=sheet-body]:[--dialog-body-padding:--spacing(${name.slice(2)})]`
      ),
  },
  // The popup has no padding of its own: the rule reaches the header and the
  // footer by their slots, restating the side upstream leaves at none.
  ...(["header", "footer"] as const).map((part) => ({
    rule: "cn-drawer-popup-spacing-sm",
    upstream: `cn-drawer-${part}-base`,
    map: (classes: string) =>
      [
        ...stepped(classes, "p"),
        ...classes.split(/\s+/).filter((name) => /^p[tb]-0$/.test(name)),
      ].map((name) => `**:data-[slot=drawer-${part}]:${name}`),
  })),
  {
    rule: "cn-empty-spacing-sm",
    upstream: "cn-empty",
    map: (classes) => stepped(classes, "p"),
  },
  {
    rule: "cn-table-cell-spacing-sm",
    upstream: "cn-table-cell",
    map: (classes) => stepped(classes, "p"),
  },
  {
    rule: "cn-table-head-spacing-sm",
    upstream: "cn-table-head",
    map: (classes) => {
      // h is not a step of stepped().
      const height: Record<string, string> = { "h-10": "h-8", "h-12": "h-10" }
      return [
        ...stepped(classes, "px"),
        ...classes.split(/\s+/).flatMap((name) => height[name] ?? []),
      ]
    },
  },
  {
    rule: "cn-chart-tooltip-spacing-sm",
    upstream: "cn-chart-tooltip",
    map: (classes) => stepped(classes, "px", "py"),
  },
  {
    rule: "cn-bubble-content-spacing-sm",
    upstream: "cn-bubble-content",
    map: (classes) => stepped(classes, "px", "py"),
  },
  // Not a spacing rule: the body's own padding, the header's, which must win
  // over cn-dialog-body's (the content's padding of a dialog).
  {
    rule: "cn-sheet-body",
    upstream: "cn-sheet-header",
    map: (classes) =>
      classes
        .split(/\s+/)
        .flatMap((name) => /^p-(\d+)$/.exec(name)?.slice(1) ?? [])
        .map((n) => `[--dialog-body-padding:--spacing(${n})]`),
  },
]

async function loadStyleMaps(style: StyleName) {
  return {
    ours: await loadStyleMap(style),
    upstream: await loadUpstreamStyleMap(style),
  }
}

/** Where a style's rule lacks a class its row asks for. */
async function spacingRuleProblems(
  rows: readonly SpacingRow[],
  load: typeof loadStyleMaps = loadStyleMaps
): Promise<string[]> {
  const problems: string[] = []
  const asked = new Set<SpacingRow>()
  const unread = new Set<SpacingRow>()
  for (const style of STYLES) {
    const sheets = await load(style)
    for (const row of rows) {
      const from = sheets.upstream[row.upstream]
      if (from === undefined) {
        unread.add(row)
        problems.push(`${style}: upstream has no ${row.upstream}`)
        continue
      }
      const have = new Set((sheets.ours[row.rule] ?? "").split(/\s+/))
      const want = row.map(from)
      if (want.length > 0) asked.add(row)
      for (const name of want) {
        if (!have.has(name)) {
          problems.push(`${style}: ${row.rule}: ${name} missing`)
        }
      }
    }
  }
  // A row that asks nothing anywhere would pass whatever our rule says.
  for (const row of rows) {
    if (!asked.has(row) && !unread.has(row)) {
      problems.push(
        `${row.rule}: map returns no class for ${row.upstream} in any style`
      )
    }
  }
  return problems
}

/** Fixture maps: the same two rules in every style unless `over` names one. */
function fixtureMaps(
  ourMap: Record<string, string>,
  upstreamMap: Record<string, string>,
  over: Partial<Record<StyleName, Record<string, string>>> = {}
) {
  return async (style: StyleName) => ({
    ours: ourMap,
    upstream: over[style] ?? upstreamMap,
  })
}

test("stepped lowers unprefixed utilities by the step table", () => {
  const classes =
    "min-h-7 px-3 py-1.5 data-inset:pl-8 has-data-[slot=kbd]:pr-1.5 dark:p-4"
  assert.deepEqual(stepped(classes, "px", "py"), ["px-2", "py-1"])
  assert.deepEqual(stepped("p-2.5 text-sm", "p"), ["p-2"])
  // Absent upstream, or only under a variant: nothing to require.
  assert.deepEqual(stepped(classes, "p", "pl", "pr"), [])
  assert.throws(() => stepped("p-5", "p"), /no step below p-5/)
  assert.deepEqual(stepped("p-12 px-3.5 gap-6", "p", "px", "gap"), [
    "p-8",
    "px-2.5",
    "gap-4",
  ])
  assert.deepEqual(
    [4, 2.5, 6, 8, 3, 2, 1.5, 1].map((n) => stepped(`p-${n}`, "p")[0]),
    ["p-3", "p-2", "p-4", "p-6", "p-2", "p-1.5", "p-1", "p-0.5"]
  )
})

const SPACING_FIXTURE_ROWS: readonly SpacingRow[] = [
  {
    rule: "cn-row-spacing-sm",
    upstream: "cn-row",
    map: (classes) => [
      ...stepped(classes, "p", "px", "py"),
      // min-h is not a step of the table: a row says what it becomes.
      ...(classes.split(/\s+/).includes("min-h-7") ? ["min-h-6"] : []),
    ],
  },
]

test("spacingRuleProblems passes rules that contain what map returns", async () => {
  assert.deepEqual(
    await spacingRuleProblems(
      SPACING_FIXTURE_ROWS,
      fixtureMaps(
        { "cn-row-spacing-sm": "min-h-6 px-2 py-1 gap-1" },
        { "cn-row": "min-h-7 px-3 py-1.5" },
        // A style without the value asks for nothing.
        { nova: { "cn-row": "text-sm" } }
      )
    ),
    []
  )
})

test("spacingRuleProblems reports a missing class in its style", async () => {
  assert.deepEqual(
    await spacingRuleProblems(
      SPACING_FIXTURE_ROWS,
      fixtureMaps(
        { "cn-row-spacing-sm": "p-2 data-inset:p-3" },
        { "cn-row": "p-2.5" },
        { luma: { "cn-row": "p-4" } }
      )
    ),
    ["luma: cn-row-spacing-sm: p-3 missing"]
  )
})

test("spacingRuleProblems reports a row that checks nothing", async () => {
  const small = { "cn-row-spacing-sm": "p-2" }
  assert.deepEqual(
    await spacingRuleProblems(
      SPACING_FIXTURE_ROWS,
      fixtureMaps(small, { "cn-row": "text-sm" })
    ),
    ["cn-row-spacing-sm: map returns no class for cn-row in any style"]
  )
  assert.deepEqual(
    await spacingRuleProblems(
      SPACING_FIXTURE_ROWS,
      fixtureMaps(small, { "cn-row": "p-2.5" }, { sera: {} })
    ),
    ["sera: upstream has no cn-row"]
  )
})

test("our spacing rules are what SPACING_ROWS gives them", async () => {
  assert.deepEqual(await spacingRuleProblems(SPACING_ROWS), [])
})
