import assert from "node:assert/strict"
import { test } from "node:test"

import { rewriteUpstreamImports } from "./upstream.ts"

test("rewriteUpstreamImports maps upstream paths to the package", () => {
  assert.equal(
    rewriteUpstreamImports(
      [
        'import { Button } from "@/registry/bases/base/ui/button"',
        'import { useIsMobile } from "@/registry/bases/base/hooks/use-mobile"',
        'import { loadHighlighter } from "@/registry/bases/base/lib/highlighter"',
        'import { Example } from "@/registry/bases/base/components/example"',
        'import { IconPlaceholder } from "@/app/(create)/components/icon-placeholder"',
        'import { cn } from "cn"',
      ].join("\n")
    ),
    [
      'import { Button } from "@athene-x/ui/components/button"',
      'import { useIsMobile } from "@athene-x/ui/hooks/use-mobile"',
      'import { loadHighlighter } from "@athene-x/ui/lib/highlighter"',
      'import { Example } from "@athene-x/ui/internal/example"',
      'import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"',
      'import { cn } from "cn"',
    ].join("\n")
  )
})

test("rewriteUpstreamImports leaves imports it does not know", () => {
  const source = 'import Image from "next/image"'
  assert.equal(rewriteUpstreamImports(source), source)
})
