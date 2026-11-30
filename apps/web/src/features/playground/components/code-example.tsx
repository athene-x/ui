"use client"

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@athene-x/ui/components/code-block"
import { useHighlightedCode } from "@athene-x/ui/hooks/use-highlighted-code"

const example = `{
  "name": "Jane Cooper",
  "email": "jane@example.com"
}`

export function CodeExample() {
  const lines = useHighlightedCode(example, "json")

  return (
    <CodeBlock size="sm" className="max-w-md">
      <CodeBlockHeader>
        <CodeBlockTitle>customer.json</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={example} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent
        codeLabel="Sample customer record in JSON"
        lineNumbers
        wrap
      >
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}
