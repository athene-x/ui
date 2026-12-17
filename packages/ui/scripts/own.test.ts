// Keeps the "Own components" list in UPSTREAM.md exact: the components we
// add have no upstream file, so they are not under Patches, and each must be
// a registry item of its own that reuses no name upstream already uses.
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"

import { knownPatches } from "./compare-upstream.ts"
import {
  borrowedSlotProblems,
  knownOwn,
  ownCollisions,
  ownCodeFiles,
  ownComponents,
  ownSources,
  readSlotProblems,
  slotReads,
  upstreamNames,
} from "./own.ts"
import { CLI_NAMES } from "./style.ts"

const packageDir = path.resolve(import.meta.dirname, "..")

test("ownComponents lists our component files that upstream has no file for", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "athene-own-test-"))
  try {
    const components = path.join(dir, "components")
    const upstream = path.join(dir, "upstream")
    await mkdir(components)
    await mkdir(upstream)
    for (const name of [
      "button.tsx",
      "button-client.tsx",
      "timeline.tsx",
      "timeline.browser.test.tsx",
      "timeline.examples.tsx",
      "timeline-client.tsx",
      "badge.type-test.tsx",
    ]) {
      await writeFile(path.join(components, name), "")
    }
    await writeFile(path.join(upstream, "button.tsx"), "")
    assert.deepEqual(await ownComponents(components, upstream), [
      "src/components/timeline.tsx",
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("knownOwn reads its section and knownPatches stops at the next heading", () => {
  const markdown = [
    "# Upstream",
    "",
    "## Own components",
    "",
    "Files upstream has no file for.",
    "",
    "- `src/components/timeline.tsx`: ours.",
    "",
    "## Patches",
    "",
    "- `src/components/button.tsx`: a patch.",
    "",
    "### Notes",
    "",
    "- `src/components/badge.tsx`: still Patches.",
    "",
    "## After",
    "",
    "- `src/components/x.tsx`: neither.",
    "",
  ].join("\n")
  assert.deepEqual([...knownOwn(markdown)], ["src/components/timeline.tsx"])
  assert.deepEqual(
    [...knownPatches(markdown)],
    ["src/components/button.tsx", "src/components/badge.tsx"]
  )
})

const COPY_BUTTON = `"use client"

function CodeBlockCopyButton(props) {
  return (
    <button data-slot="code-block-copy-button" className="cn-code-block-copy-button" {...props}>
      <span data-slot="code-block-copy-button-icon" />
      <span data-slot="mystery" />
      <span data-slot="input-group-control" />
    </button>
  )
}

export { CodeBlockCopyButton }
`

test("ownCollisions reports every name upstream already uses", () => {
  const upstream = {
    items: new Set<string>(),
    exports: new Set(["CodeBlockCopyButton", "Button"]),
    slots: new Set(["code-block-copy-button-icon", "input-group-control"]),
    styleNames: new Set(["cn-code-block-copy-button", "cn-button"]),
  }
  const own = [{ name: "code-block-copy-button", source: COPY_BUTTON }]
  assert.deepEqual(ownCollisions(own, upstream), [
    "code-block-copy-button: export CodeBlockCopyButton is upstream's",
    "code-block-copy-button: data-slot code-block-copy-button-icon is upstream's",
    "code-block-copy-button: data-slot mystery is neither code-block-copy-button-* nor an upstream part's",
    "code-block-copy-button: cn-code-block-copy-button is upstream's",
  ])
  assert.deepEqual(
    ownCollisions(own, {
      ...upstream,
      items: new Set(["code-block-copy-button"]),
    })[0],
    "code-block-copy-button: registry item name is upstream's"
  )
  // A name upstream does not use is ours to take.
  assert.deepEqual(
    ownCollisions([{ name: "timeline", source: COPY_BUTTON }], {
      items: new Set(),
      exports: new Set(),
      slots: new Set([
        "code-block-copy-button",
        "code-block-copy-button-icon",
        "mystery",
        "input-group-control",
      ]),
      styleNames: new Set(),
    }),
    []
  )
})

test("ownCollisions reads slots and exports in every form a source writes them", () => {
  const source = `export function PageHeader() {
  return useRender({ render, state: { slot: "page-header" } })
}
export const pageHeaderVariants = cva("cn-page-header-title")
const props = { "data-slot": 'page-header-title' }
export { PageHeaderTitle as Title, type PageHeaderProps }
`
  assert.deepEqual(
    ownCollisions([{ name: "page-header", source }], {
      items: new Set(),
      exports: new Set([
        "PageHeader",
        "pageHeaderVariants",
        "Title",
        "PageHeaderProps",
        "PageHeaderTitle",
      ]),
      slots: new Set(["page-header", "page-header-title"]),
      styleNames: new Set(["cn-page-header-title"]),
    }),
    [
      "page-header: export PageHeader is upstream's",
      "page-header: export pageHeaderVariants is upstream's",
      "page-header: export Title is upstream's",
      "page-header: export PageHeaderProps is upstream's",
      "page-header: data-slot page-header is upstream's",
      "page-header: data-slot page-header-title is upstream's",
      "page-header: cn-page-header-title is upstream's",
    ]
  )
})

test("ownSources reads a component with its client part", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "athene-own-test-"))
  try {
    await mkdir(path.join(dir, "src/components"), { recursive: true })
    for (const [name, source] of [
      ["timeline.tsx", "a"],
      ["timeline-client.tsx", "b"],
      ["marker-line.tsx", "c"],
    ] as const) {
      await writeFile(path.join(dir, "src/components", name), source)
    }
    assert.deepEqual(
      await ownSources(
        ["src/components/marker-line.tsx", "src/components/timeline.tsx"],
        dir
      ),
      [
        {
          file: "src/components/marker-line.tsx",
          name: "marker-line",
          parts: [{ file: "src/components/marker-line.tsx", source: "c" }],
        },
        {
          file: "src/components/timeline.tsx",
          name: "timeline",
          parts: [
            { file: "src/components/timeline.tsx", source: "a" },
            { file: "src/components/timeline-client.tsx", source: "b" },
          ],
        },
      ]
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("ownCollisions reads a data-slot written in braces", () => {
  const source = `<div>
  <span data-slot={"plain"} />
  <span data-slot={open ? "yes" : 'no'} />
  <span data-slot={side === "compared" ? "start" : undefined} />
  <span data-slot={"compared-first" !== side && "end"} />
  <span data-slot={slot} />
</div>
`
  assert.deepEqual(
    ownCollisions([{ name: "timeline", source }], {
      items: new Set(),
      exports: new Set(),
      slots: new Set(),
      styleNames: new Set(),
    }),
    ["plain", "yes", "no", "start", "end"].map(
      (slot) =>
        `timeline: data-slot ${slot} is neither timeline-* nor an upstream part's`
    )
  )
})

test("borrowedSlotProblems reports an upstream slot without a reason", () => {
  const component = {
    file: "src/components/timeline.tsx",
    name: "timeline",
    parts: [
      {
        file: "src/components/timeline.tsx",
        source: `<div data-slot="timeline"><input data-slot="input-group-control" /></div>`,
      },
      {
        file: "src/components/timeline-client.tsx",
        source: `<div data-slot={"card"} />`,
      },
    ],
  }
  const slots = new Set(["input-group-control", "card"])
  assert.deepEqual(borrowedSlotProblems([component], slots, {}), [
    "src/components/timeline.tsx: data-slot input-group-control is an upstream part's",
    "src/components/timeline-client.tsx: data-slot card is an upstream part's",
  ])
  // A reason allows that slot, in the component and its client part only.
  assert.deepEqual(
    borrowedSlotProblems([component], slots, {
      "src/components/timeline.tsx": {
        "input-group-control": "because",
        card: "because",
      },
    }),
    []
  )
  assert.deepEqual(
    borrowedSlotProblems([component], slots, {
      "src/components/timeline.tsx": {
        "input-group-control": " ",
        card: "because",
        badge: "because",
      },
      "src/components/gone.tsx": { card: "because" },
    }),
    [
      "src/components/timeline.tsx: data-slot input-group-control is allowed without a reason",
      "src/components/timeline.tsx: data-slot badge is allowed but not set",
      "src/components/gone.tsx: data-slot card is allowed but not set",
    ]
  )
})

test("slotReads reads selectors and leaves attributes", () => {
  assert.deepEqual(
    slotReads(`
      const field = node.closest('[data-slot="field"]')
      const label = field?.querySelector("[data-slot=field-label]")
      <div data-slot="tag-input" className="has-data-[slot=field-error]:x" />
    `),
    ["field", "field-label", "field-error"]
  )
  assert.deepEqual(slotReads(`<div data-slot="tag-input" />`), [])
  assert.deepEqual(
    slotReads(
      `"[data-slot='a'] group-has-data-[slot=b]/x:y *:data-[slot=c]:z [&_[data-slot=d]]:w"`
    ),
    ["a", "b", "c", "d"]
  )
})

test("slotReads reads comparisons, escaped quotes and attribute operators", () => {
  assert.deepEqual(
    slotReads(`
      child.getAttribute("data-slot") === "stepper-item"
      el.dataset.slot !== 'a'
      "b" == el.getAttribute('data-slot')
      el.dataset["slot"] === "c"
    `),
    ["stepper-item", "a", "b", "c"]
  )
  assert.deepEqual(
    slotReads(
      String.raw`"[data-slot=\"x\"]" '[data-slot^="p"]' "[data-slot*=q]" "[data-slot~='r']" "[data-slot$=s]" "[data-slot|=t]" has-data-[slot^=u]:y`
    ),
    ["x", "p", "q", "r", "s", "t", "u"]
  )
  // Setting a slot is not reading one, and a comparison with something that
  // is not a literal names no slot.
  assert.deepEqual(
    slotReads(`
      <div data-slot="own" />
      child.getAttribute("data-slot") === name
      child.getAttribute("role") === "x"
    `),
    []
  )
})

test("a selector is not a slot a component sets", () => {
  const source = `"use client"
function TagInput() {
  const field = ref.current?.closest('[data-slot="field"]')
  return <div data-slot="tag-input" />
}
`
  assert.deepEqual(
    ownCollisions([{ name: "tag-input", source }], {
      items: new Set(),
      exports: new Set(),
      slots: new Set(),
      styleNames: new Set(),
    }),
    []
  )
  assert.deepEqual(
    borrowedSlotProblems(
      [
        {
          file: "src/components/tag-input.tsx",
          name: "tag-input",
          parts: [{ file: "src/components/tag-input.tsx", source }],
        },
      ],
      new Set(["field"]),
      {}
    ),
    []
  )
})

test("readSlotProblems reports a read without a reason", () => {
  const files = [
    {
      file: "src/components/x.tsx",
      source: `<div data-slot="x" className="has-data-[slot=field-error]:p-1 *:data-[slot=x-item]:p-2" />`,
    },
    {
      file: "src/hooks/use-x.ts",
      source: `node.closest('[data-slot="field"]')`,
    },
  ]
  const slots = new Set(["field", "field-error", "card"])
  assert.deepEqual(readSlotProblems(files, slots, {}), [
    "src/components/x.tsx: reads upstream's data-slot field-error without a reason",
    "src/hooks/use-x.ts: reads upstream's data-slot field without a reason",
  ])
  assert.deepEqual(
    readSlotProblems(files, slots, {
      "src/components/x.tsx": { "field-error": "because" },
      "src/hooks/use-x.ts": { field: "because" },
    }),
    []
  )
  assert.deepEqual(
    readSlotProblems(files, slots, {
      "src/components/x.tsx": { "field-error": "because", card: "because" },
      "src/hooks/use-x.ts": { field: " " },
      "src/lib/gone.ts": { field: "because" },
    }),
    [
      "src/components/x.tsx: reading data-slot card is allowed but not done",
      "src/hooks/use-x.ts: reading data-slot field is allowed without a reason",
      "src/lib/gone.ts: reading data-slot field is allowed but not done",
    ]
  )
})

test("ownCodeFiles reads our components, client parts, hooks and lib", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "athene-own-test-"))
  try {
    const write = async (file: string, source: string) => {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true })
      await writeFile(path.join(dir, file), source)
    }
    for (const [file, source] of [
      ["src/components/button.tsx", "patched"],
      ["src/components/timeline.tsx", "a"],
      ["src/components/timeline-client.tsx", "b"],
      ["src/components/timeline.browser.test.tsx", "test"],
      ["src/components/timeline.examples.tsx", "examples"],
      ["src/hooks/use-mobile.ts", "upstream's hook"],
      ["src/hooks/use-x.ts", "c"],
      ["src/lib/utils.ts", "upstream's lib"],
      ["src/lib/highlighter.tsx", "upstream's lib"],
      ["src/lib/mask.ts", "d"],
      ["src/lib/view.tsx", "e"],
      ["upstream/base/ui/button.tsx", ""],
      ["upstream/base/hooks/use-mobile.ts", ""],
      ["upstream/base/lib/utils.ts", ""],
      ["upstream/base/lib/highlighter.tsx", ""],
    ] as const) {
      await write(file, source)
    }
    assert.deepEqual(await ownCodeFiles(dir), [
      { file: "src/components/timeline-client.tsx", source: "b" },
      { file: "src/components/timeline.tsx", source: "a" },
      { file: "src/hooks/use-x.ts", source: "c" },
      { file: "src/lib/mask.ts", source: "d" },
      { file: "src/lib/view.tsx", source: "e" },
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

function componentSource(name: string): Promise<string> {
  return readFile(path.join(packageDir, `src/components/${name}.tsx`), "utf8")
}

/** The string literals of the first `className={cn(` after `start`. */
function classStrings(source: string, start: string): string[] {
  const from = source.indexOf(start)
  assert.notEqual(from, -1, start)
  const open = source.indexOf("className={cn(", from)
  assert.notEqual(open, -1, `${start}: className={cn(`)
  const call = source.slice(open, source.indexOf(")}", open))
  return [...call.matchAll(/"([^"]*)"/g)].map((match) => match[1]!)
}

// The number field renders its own <input>, so it carries a copy of the class
// strings of InputGroupInput and the Input inside it.
test("number-field.tsx's copied classes still match input.tsx and input-group.tsx", async () => {
  const [input] = classStrings(
    await componentSource("input"),
    "function Input("
  )
  const [groupInput] = classStrings(
    await componentSource("input-group"),
    "function InputGroupInput("
  )
  assert.deepEqual(
    classStrings(
      await componentSource("number-field"),
      "<NumberFieldPrimitive.Input"
    ),
    // `tabular-nums` is the number field's own.
    [input, `${groupInput} tabular-nums`],
    "change number-field.tsx in the same change as input.tsx or input-group.tsx"
  )
})

async function upstreamMarkdown(): Promise<string> {
  return readFile(path.join(packageDir, "UPSTREAM.md"), "utf8")
}

function sorted(values: Iterable<string>): string[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- a copy; lib lacks toSorted
  return [...values].sort()
}

test("UPSTREAM.md lists exactly our own component files", async () => {
  assert.deepEqual(
    sorted(knownOwn(await upstreamMarkdown())),
    await ownComponents(),
    "a component file upstream has no file for goes under Own components in UPSTREAM.md, and only such a file"
  )
})

type RegistryJsonItem = {
  name: string
  type: string
  files?: { path: string; type: string }[]
}

test("every own component is a registry.json item of its own", async () => {
  const { items } = JSON.parse(
    await readFile(path.join(packageDir, "registry.json"), "utf8")
  ) as { items: RegistryJsonItem[] }
  const problems: string[] = []
  for (const file of await ownComponents()) {
    const name = path.basename(file, ".tsx")
    const item = items.find((candidate) => candidate.name === name)
    if (!item) {
      problems.push(`${file}: no registry.json item "${name}"`)
      continue
    }
    if (item.type !== "registry:ui") {
      problems.push(`${file}: item "${name}" is ${item.type}, not registry:ui`)
    }
    assert.ok(item.files, `${name} has files`)
    if (
      item.files.length !== 1 ||
      item.files[0]!.path !== file ||
      item.files[0]!.type !== "registry:ui"
    ) {
      problems.push(
        `${file}: item "${name}" must have the one file { path: "${file}", type: "registry:ui" }`
      )
    }
  }
  assert.deepEqual(problems, [])
})

test("the upstream name sets read what upstream uses", async () => {
  const upstream = await upstreamNames()
  assert.ok(upstream.items.has("button"), "item button")
  assert.ok(upstream.items.has("use-mobile"), "hook item use-mobile")
  assert.ok(upstream.items.has("utils"), "lib item utils")
  assert.ok(upstream.exports.has("CodeBlockCopyButton"), "export")
  assert.ok(upstream.exports.has("buttonVariants"), "export of a const")
  assert.ok(upstream.slots.has("input-group-control"), "JSX data-slot")
  assert.ok(upstream.slots.has("badge"), "useRender state slot")
  assert.ok(upstream.styleNames.has("cn-card-title"), "style name")
  // Names inside upstream's examples are not upstream's parts (decision M2).
  assert.equal(upstream.exports.has("CheckboxGroup"), false)
  assert.equal(upstream.slots.has("checkbox-group"), false)
  // The positive control the plan names: a separate copy button item would
  // reuse the export upstream's code-block.tsx already has.
  assert.deepEqual(
    ownCollisions(
      [{ name: "code-block-copy-button", source: COPY_BUTTON }],
      upstream
    ).filter((problem) => problem.includes("export")),
    ["code-block-copy-button: export CodeBlockCopyButton is upstream's"]
  )
})

/**
 * The upstream `data-slot`s our own components put on an element on purpose,
 * by component file (an entry covers its client part), each with its reason.
 */
const BORROWED_SLOTS: Record<string, Record<string, string>> = {
  "src/components/number-field.tsx": {
    "input-group-control":
      "Base UI's NumberField.Input renders its own <input>, and cn-input-group reads this slot for the focus ring, as on InputGroupInput",
  },
  "src/components/data-table.tsx": {
    "table-row":
      "TableRow's own slot, set again on the row a ContextMenuTrigger renders, so that the trigger's slot does not replace it",
  },
}

test("our own components set an upstream part's data-slot only with a reason", async () => {
  assert.deepEqual(
    borrowedSlotProblems(
      await ownSources(),
      (await upstreamNames()).slots,
      BORROWED_SLOTS
    ),
    [],
    "upstream's rules would restyle it as that part (decision M5)"
  )
})

test("our own components collide with nothing upstream", async () => {
  const own = (await ownSources()).map(({ name, parts }) => ({
    name,
    source: parts.map((part) => part.source).join("\n"),
  }))
  assert.deepEqual(
    ownCollisions(own, await upstreamNames()),
    [],
    "upstream keeps its names and ours change (decision M2)"
  )
})

/**
 * The upstream `data-slot`s our own code reads (a selector, or a class under
 * `data-[slot=…]`) on purpose, by file, each with its reason.
 */
const FIELD_PARTS =
  "finds the enclosing Field's own parts to label, describe and invalidate a control Base UI does not wire (decision N2)"

const READ_SLOTS: Record<string, Record<string, string>> = {
  "src/components/page-header.tsx": {
    breadcrumb:
      "upstream's Breadcrumb placed in the header spans the full row above the title, and the actions start below it",
  },
  "src/hooks/use-enclosing-field.ts": {
    field: FIELD_PARTS,
    "field-label": FIELD_PARTS,
    "field-description": FIELD_PARTS,
    "field-error": FIELD_PARTS,
  },
  "src/components/timeline.tsx": {
    avatar:
      "upstream's Avatar placed in the indicator fills it, without the border or the tint",
  },
}

test("our own code reads an upstream part's data-slot only with a reason", async () => {
  assert.deepEqual(
    readSlotProblems(
      await ownCodeFiles(),
      (await upstreamNames()).slots,
      READ_SLOTS
    ),
    [],
    "a read ties our look or behaviour to an upstream part's markup (N7)"
  )
})

/**
 * What an own component lacks of `<name>.browser.test.tsx` and
 * `<name>.examples.tsx`. `has` says whether a file exists.
 */
function missingTestFiles(
  components: readonly string[],
  has: (file: string) => boolean
): string[] {
  return components.flatMap((file) => {
    const stem = file.replace(/\.tsx$/, "")
    return [`${stem}.browser.test.tsx`, `${stem}.examples.tsx`].filter(
      (needed) => !has(needed)
    )
  })
}

test("missingTestFiles asks for both test files", () => {
  const files = new Set([
    "src/components/b.browser.test.tsx",
    "src/components/b.examples.tsx",
    "src/components/c.browser.test.tsx",
  ])
  assert.deepEqual(
    missingTestFiles(
      [
        "src/components/a.tsx",
        "src/components/b.tsx",
        "src/components/c.tsx",
        "src/components/d.tsx",
      ],
      (file) => files.has(file)
    ),
    [
      "src/components/a.browser.test.tsx",
      "src/components/a.examples.tsx",
      "src/components/c.examples.tsx",
      "src/components/d.browser.test.tsx",
      "src/components/d.examples.tsx",
    ]
  )
})

test("every own component has tests and examples", async () => {
  const components = await ownComponents()
  assert.ok(components.includes("src/components/tag-input.tsx"))
  assert.deepEqual(
    missingTestFiles(components, (file) =>
      existsSync(path.join(packageDir, file))
    ),
    []
  )
})

/**
 * The `cn-*` names a file writes more than once, as `file: name ×count`.
 * shadcn's style transform resolves a name only at its first place in a file
 * and empties every later one without an error, and a copy in a comment
 * fails the build. The CLI's own names are left alone, so they may repeat.
 */
function repeatedStyleNames(
  files: readonly { file: string; source: string }[]
): string[] {
  return files.flatMap(({ file, source }) => {
    const counts = new Map<string, number>()
    for (const [name] of source.matchAll(
      /(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*/g
    )) {
      if (!CLI_NAMES.has(name)) counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return [...counts]
      .filter(([, count]) => count > 1)
      .map(([name, count]) => `${file}: ${name} ×${count}`)
  })
}

test("repeatedStyleNames reports a cn- name written twice, in code or a comment", () => {
  assert.deepEqual(
    repeatedStyleNames([
      {
        file: "src/components/a.tsx",
        source: [
          'const corner = cva("cn-a-bar")',
          'const frame = cva("cn-a-bar cn-a")',
          "// cn-a is the frame",
          '<svg className="cn-rtl-flip" /><svg className="cn-rtl-flip" />',
          '<div className="cn-a-bar-text" />',
        ].join("\n"),
      },
      { file: "src/components/b.tsx", source: 'cva("cn-b") // cn-b-x' },
    ]),
    ["src/components/a.tsx: cn-a-bar ×2", "src/components/a.tsx: cn-a ×2"]
  )
})

test("our own code writes each cn- name once per file", async () => {
  const files = (await ownSources()).flatMap(({ parts }) => parts)
  assert.ok(files.some(({ file }) => file === "src/components/gantt.tsx"))
  assert.deepEqual(
    repeatedStyleNames(files),
    [],
    "the style transform resolves only the first and empties the rest, silently"
  )
})
