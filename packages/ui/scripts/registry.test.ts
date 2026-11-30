import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { toRegistryImports, toRegistryTarget } from "../src/lib/registry.ts"
import { parseCss } from "./parse-css.ts"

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

test("registry items list every package file they import", async () => {
  const packageDir = path.resolve(import.meta.dirname, "..")
  const registry = JSON.parse(
    await readFile(path.join(packageDir, "registry.json"), "utf8")
  ) as {
    items: {
      name: string
      registryDependencies?: string[]
      files?: { path: string }[]
    }[]
  }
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
