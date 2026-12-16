import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { toRegistryImports, toRegistryTarget } from "../src/lib/registry.ts"
import { tokensItem } from "./build-registry.ts"
import { parseCss } from "./parse-css.ts"
import {
  dependencyProblems,
  loadRegistryItems,
  mergeItems,
  missingInternalDependencies,
  packageImports,
  removedItemNames,
  type RegistryItem,
} from "./registry-items.ts"

test("parseCss reads nested blocks and declarations", () => {
  const css = parseCss(`
    @import "tailwindcss";
    @source "../**/*.{ts,tsx}";
    @theme inline {
      --font-sans: var(
        --a,
        b
      );
      @keyframes spin { to { rotate: 1turn; } }
    }
    :root { --radius: 0.5rem; }
  `)
  assert.deepEqual(css, {
    "@theme inline": {
      "--font-sans": "var( --a, b )",
      "@keyframes spin": { to: { rotate: "1turn" } },
    },
    ":root": { "--radius": "0.5rem" },
  })
})

test("parseCss rejects a repeated selector instead of dropping the first", () => {
  assert.throws(
    () => parseCss(":root { --a: 1; } :root { --b: 2; }"),
    /":root" appears more than once/
  )
})

test("parseCss rejects a repeated property in one block", () => {
  assert.throws(
    () => parseCss(":root { --a: 1; --a: 2; }"),
    /"--a" appears more than once/
  )
})

test("toRegistryImports maps package imports to the athene-x folders", () => {
  assert.equal(
    toRegistryImports(
      [
        'import { Button } from "@athene-x/ui/components/button"',
        'import { cn } from "@athene-x/ui/lib/utils"',
        'import { useIsMobile } from "@athene-x/ui/hooks/use-mobile"',
        'import { IconX } from "@tabler/icons-react"',
      ].join("\n")
    ),
    [
      'import { Button } from "@/components/athene-x/button"',
      'import { cn } from "@/lib/athene-x/utils"',
      'import { useIsMobile } from "@/hooks/athene-x/use-mobile"',
      'import { IconX } from "@tabler/icons-react"',
    ].join("\n")
  )
})

test("toRegistryTarget installs each file in its athene-x folder", () => {
  assert.equal(
    toRegistryTarget("src/components/button.tsx"),
    "components/athene-x/button.tsx"
  )
  assert.equal(toRegistryTarget("src/lib/utils.ts"), "lib/athene-x/utils.ts")
  assert.equal(
    toRegistryTarget("src/hooks/use-mobile.ts"),
    "hooks/athene-x/use-mobile.ts"
  )
  assert.throws(() => toRegistryTarget("src/styles/globals.css"))
})

test("toRegistryImports rewrites every occurrence, whatever the import form", () => {
  assert.equal(
    toRegistryImports(
      [
        'import type { PartProps } from "@athene-x/ui/lib/render"',
        "export * from '@athene-x/ui/components/card'",
        'const lazy = () => import("@athene-x/ui/components/chart")',
        'import { a } from "@athene-x/ui/lib/a"; import { b } from "@athene-x/ui/lib/b"',
      ].join("\n")
    ),
    [
      'import type { PartProps } from "@/lib/athene-x/render"',
      "export * from '@/components/athene-x/card'",
      'const lazy = () => import("@/components/athene-x/chart")',
      'import { a } from "@/lib/athene-x/a"; import { b } from "@/lib/athene-x/b"',
    ].join("\n")
  )
})

test("toRegistryImports leaves everything else as it is", () => {
  const source = [
    'import "@athene-x/ui/globals.css"',
    'import { themes } from "@athene-x/ui/themes"',
    'import x from "@athene-x/ui"',
    'import y from "@athene-x/uikit/lib/y"',
    'import z from "@other/ui/lib/z"',
    'import w from "@/lib/w"',
  ].join("\n")
  assert.equal(toRegistryImports(source), source)
  assert.equal(toRegistryImports(""), "")
})

test("toRegistryTarget keeps the file name and extension", () => {
  assert.equal(
    toRegistryTarget("src/lib/highlighter.tsx"),
    "lib/athene-x/highlighter.tsx"
  )
  assert.equal(
    toRegistryTarget("src/components/data-table.browser.test.tsx"),
    "components/athene-x/data-table.browser.test.tsx"
  )
})

test("toRegistryTarget rejects files outside the three folders", () => {
  for (const file of [
    "",
    "src/lib",
    "src/lib/",
    "src/lib/nested/file.ts",
    "src/themes/index.ts",
    "lib/utils.ts",
    "./src/lib/utils.ts",
    "/abs/src/lib/utils.ts",
    "packages/ui/src/lib/utils.ts",
    "src/toString/utils.ts",
  ]) {
    assert.throws(
      () => toRegistryTarget(file),
      new Error(`${file} is not in src/components, src/lib or src/hooks`)
    )
  }
})

test("toRegistryImports writes the icon placeholder back to the upstream path", () => {
  assert.equal(
    toRegistryImports(
      'import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"'
    ),
    'import { IconPlaceholder } from "@/app/(create)/components/icon-placeholder"'
  )
})

test("loadRegistryItems maps upstream files into src and keeps our utils", async () => {
  const items = await loadRegistryItems()
  const button = items.find((item) => item.name === "button")
  assert.equal(button?.files?.[0]?.path, "src/components/button.tsx")
  assert.equal(button?.meta, undefined)
  const utils = items.filter((item) => item.name === "utils")
  assert.equal(utils.length, 1)
  assert.equal(utils[0]?.files?.[0]?.path, "src/lib/utils.ts")
})

test("the registry has no code-block-copy-button item and no theme items", async () => {
  const packageDir = path.resolve(import.meta.dirname, "..")
  const ours = JSON.parse(
    await readFile(path.join(packageDir, "registry.json"), "utf8")
  ) as { items: RegistryItem[] }
  // MIGRATION.md tells projects these items are gone; one coming back in
  // registry.json, or from upstream, would contradict it.
  for (const items of [ours.items, await loadRegistryItems()]) {
    assert.deepEqual(
      removedItemNames(items),
      [],
      "an item MIGRATION.md lists as removed is back in the registry"
    )
  }
  // The control: the check finds a theme item and the old copy button.
  assert.deepEqual(
    removedItemNames([
      { name: "button", type: "registry:ui" },
      { name: "theme-bold", type: "registry:style" },
      { name: "code-block-copy-button", type: "registry:ui" },
    ]),
    ["theme-bold", "code-block-copy-button"]
  )
})

test("loadRegistryItems rejects other duplicate names", () => {
  assert.throws(
    () =>
      mergeItems(
        [{ name: "dialog", type: "registry:ui" }],
        [{ name: "dialog", type: "registry:ui" }]
      ),
    /dialog/
  )
})

test("registry items list every package file they import", async () => {
  const packageDir = path.resolve(import.meta.dirname, "..")
  const registry = { items: await loadRegistryItems() }
  const ownerOf = new Map(
    registry.items.flatMap((item) =>
      (item.files ?? []).map((file) => [
        file.path.replace(/^src\//, "").replace(/\.tsx?$/, ""),
        item.name,
      ])
    )
  )
  const missing: string[] = []
  for (const item of registry.items) {
    for (const file of item.files ?? []) {
      const source = await readFile(path.join(packageDir, file.path), "utf8")
      for (const [, target] of source.matchAll(
        /from "@athene-x\/ui\/((?:components|lib|hooks)\/[\w-]+)"/g
      )) {
        const owner = ownerOf.get(target!)
        if (owner === undefined) {
          missing.push(`${item.name}: ${target} is in no registry item`)
        } else if (
          owner !== item.name &&
          !item.registryDependencies?.includes(owner)
        ) {
          missing.push(`${item.name}: add "${owner}" to registryDependencies`)
        }
      }
    }
  }
  assert.deepEqual(missing, [])
})

test("loadRegistryItems declares cn for every item that imports it", async () => {
  const items = await loadRegistryItems()
  const dialog = items.find((item) => item.name === "dialog")
  assert.ok(dialog?.dependencies?.includes("cn"))
  const hook = items.find((item) => item.name === "use-mobile")
  assert.ok(hook && !hook.dependencies?.includes("cn"))
  for (const item of items) {
    const count = (item.dependencies ?? []).filter((d) => d === "cn").length
    assert.ok(count <= 1, `${item.name} lists cn twice`)
  }
})

test("missingInternalDependencies finds the items a file imports", () => {
  const ownerOf = new Map([
    ["lib/warn", "warn"],
    ["components/button", "button"],
    ["components/card", "card"],
  ])
  const source = [
    'import { warnOnce } from "@athene-x/ui/lib/warn"',
    'import { Button } from "@athene-x/ui/components/button"',
    'import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"',
    'import { Card } from "@athene-x/ui/components/card"',
    'import { Card as Again } from "@athene-x/ui/components/card"',
  ].join("\n")
  assert.deepEqual(
    missingInternalDependencies(
      { name: "dialog", type: "registry:ui", registryDependencies: ["button"] },
      [source],
      ownerOf
    ),
    ["warn", "card"]
  )
  assert.deepEqual(
    missingInternalDependencies(
      { name: "warn", type: "registry:lib" },
      ['import { x } from "@athene-x/ui/lib/warn"'],
      ownerOf
    ),
    []
  )
})

test("missingInternalDependencies throws for an import no item owns", () => {
  assert.throws(
    () =>
      missingInternalDependencies(
        { name: "dialog", type: "registry:ui" },
        ['import x from "@athene-x/ui/lib/nope"'],
        new Map([["lib/warn", "warn"]])
      ),
    /dialog imports @athene-x\/ui\/lib\/nope, which no registry item owns/
  )
})

test("missingInternalDependencies reads every import form on its own", () => {
  const forms: [owner: string, source: string][] = [
    ["static", 'import { a } from "@athene-x/ui/components/static"'],
    ["typed", 'import type { A } from "@athene-x/ui/components/typed"'],
    ["reexport", 'export { b } from "@athene-x/ui/lib/reexport"'],
    ["star", 'export * from "@athene-x/ui/lib/star"'],
    [
      "multiline",
      'import {\n  c,\n  d,\n} from "@athene-x/ui/hooks/multiline"',
    ],
    ["dynamic", 'const m = await import("@athene-x/ui/hooks/dynamic")'],
    ["bare", 'import "@athene-x/ui/lib/bare"'],
    ["ext", 'import { e } from "@athene-x/ui/lib/ext.ts"'],
    ["extx", 'import { f } from "@athene-x/ui/components/extx.tsx"'],
    ["single", "import { g } from '@athene-x/ui/lib/single'"],
  ]
  const ownerOf = new Map(
    forms.map(([owner, source]): [string, string] => [
      /@athene-x\/ui\/([\w/-]+?)(?:\.tsx?)?["']/.exec(source)![1]!,
      owner,
    ])
  )
  for (const [owner, source] of forms) {
    assert.deepEqual(
      missingInternalDependencies(
        { name: "item", type: "registry:ui" },
        [source],
        ownerOf
      ),
      [owner],
      `${owner}: ${source}`
    )
  }
  assert.deepEqual(
    missingInternalDependencies(
      { name: "item", type: "registry:ui" },
      [
        'import { x } from "@athene-x/ui/internal/example"',
        'import { y } from "@athene-x/ui/internal/icon-placeholder"',
      ],
      ownerOf
    ),
    []
  )
})

test("packageImports reads every value import form as a package name", () => {
  assert.deepEqual(
    packageImports(
      [
        "import {",
        "  DragDropProvider,",
        "  useDroppable,",
        '} from "@dnd-kit/react/sortable"',
        'import { useSortable } from "@dnd-kit/react"',
      ].join("\n")
    ),
    ["@dnd-kit/react"]
  )
  assert.deepEqual(
    packageImports('import type { DateRange } from "react-day-picker"'),
    []
  )
  assert.deepEqual(packageImports('import { type A, b } from "y"'), ["y"])
  assert.deepEqual(
    packageImports(
      [
        'import Default from "default-pkg"',
        'import X, { type A } from "mixed"',
        'import * as Ns from "ns/sub/path"',
        "import { c } from 'single-quoted'",
        'import "side-effect/style.css"',
        'const lazy = () => import("dynamic")',
        'export { d } from "reexport"',
        'export * from "star"',
        'export * as all from "star-as"',
        'import { useRender } from "@base-ui/react/use-render"',
      ].join("\n")
    ),
    [
      "@base-ui/react",
      "default-pkg",
      "dynamic",
      "mixed",
      "ns",
      "reexport",
      "side-effect",
      "single-quoted",
      "star",
      "star-as",
    ]
  )
})

test("packageImports skips type-only imports, our own files and node builtins", () => {
  assert.deepEqual(
    packageImports(
      [
        "export { a }",
        'import type { B } from "type-after-export"',
        "import {",
        "  type C,",
        "  type D,",
        '} from "all-types"',
        'import type * as React from "react"',
        'export type { E } from "type-reexport"',
        'export type * from "type-star"',
        'export { type F } from "type-only-reexport"',
        'import { g } from "./relative"',
        'import { h } from "../parent"',
        'import { i } from "@athene-x/ui/components/button"',
        'import { j } from "@athene-x/ui/internal/icon-placeholder"',
        'import { readFile } from "node:fs/promises"',
        '// a comment that says import { k } from "in-comment"',
        'warnOnce("move it: import { l } from \\"in-string\\"")',
      ].join("\n")
    ),
    []
  )
})

test("packageImports sorts and dedupes across sources", () => {
  assert.deepEqual(
    packageImports(
      'import { b } from "b"\nimport { a } from "a/x"\nimport { a2 } from "a"'
    ),
    ["a", "b"]
  )
})

test("dependencyProblems reports missing, unused and unpinned packages", () => {
  const item: RegistryItem = {
    name: "kanban",
    type: "registry:ui",
    dependencies: ["@dnd-kit/react", "@tanstack/react-table", "left-pad@1.3.0"],
  }
  const sources = [
    'import { cva } from "class-variance-authority"',
    'import { cn } from "cn"',
    'import { useState } from "react"',
    'import { useSortable } from "@dnd-kit/react/sortable"',
    'import { useTable } from "@tanstack/react-table"',
    'import { move } from "@dnd-kit/helpers"',
  ]
  assert.deepEqual(
    dependencyProblems(
      item,
      sources,
      new Set(["class-variance-authority", "cn", "react", "react-dom"]),
      { "@dnd-kit/react": "0.5.3", "@tanstack/react-table": "catalog:" }
    ),
    [
      "kanban: imports @dnd-kit/helpers, which is not in its dependencies",
      "kanban: package.json pins @dnd-kit/react to 0.5.3, so list @dnd-kit/react@0.5.3",
      "kanban: lists left-pad, which it does not import",
    ]
  )
  assert.deepEqual(
    dependencyProblems(
      {
        ...item,
        dependencies: [
          "@dnd-kit/react@0.5.3",
          "@dnd-kit/helpers",
          "@tanstack/react-table@^9",
        ],
      },
      sources,
      new Set(["class-variance-authority", "cn", "react", "react-dom"]),
      { "@dnd-kit/react": "0.5.3", "@tanstack/react-table": "catalog:" }
    ),
    []
  )
})

test("our items list the packages they import", async () => {
  const packageDir = path.resolve(import.meta.dirname, "..")
  const { items } = JSON.parse(
    await readFile(path.join(packageDir, "registry.json"), "utf8")
  ) as { items: RegistryItem[] }
  const packageJson = JSON.parse(
    await readFile(path.join(packageDir, "package.json"), "utf8")
  ) as { dependencies: Record<string, string> }
  const provided = new Set([
    ...((await tokensItem()).dependencies ?? []),
    "cn",
    "react",
    "react-dom",
  ])
  const problems: string[] = []
  const imported = new Map<string, string[]>()
  for (const item of items) {
    const sources = await Promise.all(
      (item.files ?? []).map((file) =>
        readFile(path.join(packageDir, file.path), "utf8")
      )
    )
    imported.set(item.name, sources.flatMap(packageImports))
    problems.push(
      ...dependencyProblems(item, sources, provided, packageJson.dependencies)
    )
  }
  assert.deepEqual(problems, [])
  // Not vacuous: the items were read, and an import outside the set is seen.
  assert.ok(items.length > 0, "registry.json lists no items")
  assert.ok(
    imported.get("data-table")?.includes("@tanstack/react-table"),
    "data-table's import of @tanstack/react-table is not seen"
  )
})

/** The paths of registry items that are test or example files. */
function shippedTestFiles(
  items: readonly { name: string; files?: readonly { path: string }[] }[]
): string[] {
  return items.flatMap((item) =>
    (item.files ?? [])
      .filter((file) => /\.(?:test|examples)\.tsx?$/.test(file.path))
      .map((file) => `${item.name}: ${file.path}`)
  )
}

test("shippedTestFiles finds a test and an example file", () => {
  assert.deepEqual(
    shippedTestFiles([
      {
        name: "x",
        files: [
          { path: "src/components/x.tsx" },
          { path: "src/components/x.browser.test.tsx" },
          { path: "src/components/x.examples.tsx" },
          { path: "src/internal/smoke.test.tsx" },
          { path: "src/lib/examples.ts" },
        ],
      },
    ]),
    [
      "x: src/components/x.browser.test.tsx",
      "x: src/components/x.examples.tsx",
      "x: src/internal/smoke.test.tsx",
    ]
  )
})

test("no item ships a test or example file", async () => {
  const registry = JSON.parse(
    await readFile(path.join(import.meta.dirname, "../registry.json"), "utf8")
  ) as { items: { name: string; files?: { path: string }[] }[] }
  assert.ok(registry.items.length > 0)
  assert.deepEqual(shippedTestFiles(registry.items), [])
})
