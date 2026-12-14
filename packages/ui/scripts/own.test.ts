// Keeps the "Own components" list in UPSTREAM.md exact: the components we
// add have no upstream file, so they are not under Patches, and each must be
// a registry item of its own that reuses no name upstream already uses.
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"

import { knownPatches } from "./compare-upstream.ts"
import { knownOwn, ownCollisions, ownComponents, upstreamNames } from "./own.ts"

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
      "timeline.stories.tsx",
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

test("our own components collide with nothing upstream", async () => {
  const own = await Promise.all(
    (await ownComponents()).map(async (file) => ({
      name: path.basename(file, ".tsx"),
      source: await readFile(path.join(packageDir, file), "utf8"),
    }))
  )
  assert.deepEqual(
    ownCollisions(own, await upstreamNames()),
    [],
    "upstream keeps its names and ours change (decision M2)"
  )
})
