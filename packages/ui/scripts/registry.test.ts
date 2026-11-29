import assert from "node:assert/strict"
import { test } from "node:test"

import { toRegistryImports } from "../src/lib/registry.ts"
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

test("toRegistryImports maps package imports to client aliases", () => {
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
      'import { Button } from "@/components/ui/button"',
      'import { cn } from "@/lib/utils"',
      'import { useIsMobile } from "@/hooks/use-mobile"',
      'import { IconX } from "@tabler/icons-react"',
    ].join("\n")
  )
})
