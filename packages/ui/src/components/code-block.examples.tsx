import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@athene-x/ui/components/code-block"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const install = "pnpm dlx shadcn@latest add @athene-x/code-block"

// Upstream's code block example is not vendored (it needs `streamdown`), so
// these show the parts. `codeLabel` names the code for screen readers;
// `copyLabel`, `copiedLabel` and `errorLabel` are the copy button's texts.
export function WithHeader() {
  return (
    <CodeBlock className="w-full max-w-lg">
      <CodeBlockHeader>
        <CodeBlockTitle>
          <IconPlaceholder
            lucide="TerminalIcon"
            tabler="IconTerminal"
            hugeicons="ComputerTerminal01Icon"
            phosphor="TerminalIcon"
            remixicon="RiTerminalBoxLine"
          />
          Terminal
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton
            value={install}
            copyLabel="Copy command"
            copiedLabel="Command copied"
            errorLabel="Could not copy"
          />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent codeLabel="Install command">{install}</CodeBlockContent>
    </CodeBlock>
  )
}

const diff = [
  { text: "export function Greeting({ name }) {", variant: "default" },
  { text: "  return <p>Hello {name}</p>", variant: "removed" },
  {
    text: '  return <p className="text-lg">Hello, {name}!</p>',
    variant: "added",
  },
  { text: "}", variant: "default" },
] as const

// Line numbers and the added and removed lines of a diff.
export function Diff() {
  return (
    <CodeBlock className="w-full max-w-lg">
      <CodeBlockHeader>
        <CodeBlockTitle>components/greeting.tsx</CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers codeLabel="Changes to greeting.tsx">
        {diff.map((line, index) => (
          <CodeBlockLine key={index} variant={line.variant}>
            {line.text}
          </CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}
