import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@athene-x/ui/components/code-block"
import { useHighlightedCode } from "@athene-x/ui/hooks/use-highlighted-code"
import { highlightCode, loadHighlighter } from "@athene-x/ui/lib/highlighter"

const meta = {
  title: "Components/Code Block",
  component: CodeBlock,
} satisfies Meta<typeof CodeBlock>
export default meta
type Story = StoryObj<typeof meta>

const source =
  "const order = 34\n\nconst filename = 'customer-notification-preferences.json'\n"

export const CopyWithLineNumbers: Story = {
  beforeEach: () => {
    const write = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
      undefined
    )
    return () => write.mockRestore()
  },
  render: () => (
    <CodeBlock className="w-56 max-w-full">
      <CodeBlockHeader>
        <CodeBlockTitle>order.js</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={source} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers startLine={10}>
        {source}
      </CodeBlockContent>
      <CodeBlockFooter>Customer export example</CodeBlockFooter>
    </CodeBlock>
  ),
  play: async ({ canvas }) => {
    const copy = canvas.getByRole("button", { name: "Copy code" })
    const region = canvas.getByRole("region", { name: "Code sample" })
    await expect(getComputedStyle(region).counterReset).toBe("code-line 9")
    await expect(getComputedStyle(region).paddingLeft).toBe("24px")
    await expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
    await userEvent.tab()
    await expect(copy).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(navigator.clipboard.writeText).toHaveBeenCalledWith(source)
    await waitFor(() => expect(copy).toHaveAttribute("data-copied"))
    await expect(copy).toHaveAccessibleName("Copy code")
    await expect(canvas.getByRole("status")).toHaveTextContent("Copied")
    await userEvent.tab()
    await expect(region).toHaveFocus()
    await expect(getComputedStyle(region).boxShadow).not.toBe("none")
  },
}

export const FailureAndEmpty: Story = {
  beforeEach: () => {
    const write = spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("Clipboard unavailable")
    )
    return () => write.mockRestore()
  },
  render: () => (
    <div className="grid w-56 gap-3">
      <CodeBlock size="sm" variant="destructive">
        <CodeBlockHeader>
          <CodeBlockCopyButton
            value="{}"
            copyLabel="คัดลอกโค้ด"
            errorLabel="คัดลอกไม่สำเร็จ"
          />
        </CodeBlockHeader>
        <CodeBlockContent wrap codeLabel="ตัวอย่างโค้ด">
          <CodeBlockLine variant="removed">{"{}"}</CodeBlockLine>
        </CodeBlockContent>
      </CodeBlock>
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockCopyButton value="" copyLabel="Copy empty example" />
        </CodeBlockHeader>
        <CodeBlockContent codeLabel="Empty example" />
      </CodeBlock>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Copy empty example" })
    ).toBeDisabled()
    const region = canvas.getByRole("region", { name: "ตัวอย่างโค้ด" })
    await expect(getComputedStyle(region).paddingLeft).toBe("16px")
    await userEvent.click(canvas.getByRole("button", { name: "คัดลอกโค้ด" }))
    await expect(await canvas.findByText("คัดลอกไม่สำเร็จ")).toBeVisible()
    await expect(canvas.getByRole("button", { name: "คัดลอกโค้ด" })).toBeEnabled()
  },
}

function StreamingExample() {
  const [value, setValue] = useState('{\n  "city": "Bangkok"')
  const lines = useHighlightedCode(value, "json")
  return (
    <>
      <CodeBlock size="sm" className="w-56" dir="rtl">
        <CodeBlockContent lineNumbers wrap>
          {lines.map((line, index) => (
            <CodeBlockLine
              key={index}
              variant={index === 1 ? "highlighted" : "default"}
            >
              {line}
            </CodeBlockLine>
          ))}
        </CodeBlockContent>
      </CodeBlock>
      <button
        type="button"
        onClick={() => setValue((previous) => `${previous}\n}`)}
      >
        Finish line
      </button>
    </>
  )
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => <StreamingExample />,
  play: async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Code sample" })
    const block = region.parentElement!
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    // Shiki loads its grammar and themes on demand, which can take a moment under load.
    await waitFor(
      () =>
        expect(region.querySelector('[style*="--shiki-dark"]')).not.toBeNull(),
      { timeout: 5000 }
    )
    await expect(getComputedStyle(block).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(region.querySelector("pre")!).direction).toBe(
      "ltr"
    )
    await userEvent.click(canvas.getByRole("button", { name: "Finish line" }))
    await expect(
      region.querySelectorAll('[data-slot="code-block-line"]')
    ).toHaveLength(3)
    await expect(region).toHaveTextContent("Bangkok")
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

let finishCopy: () => void = () => {}

export const CopyInProgress: Story = {
  beforeEach: () => {
    const write = spyOn(navigator.clipboard, "writeText").mockImplementation(
      () => new Promise<void>((resolve) => (finishCopy = resolve))
    )
    return () => write.mockRestore()
  },
  render: () => (
    <CodeBlock size="sm" className="w-56">
      <CodeBlockHeader>
        <CodeBlockActions>
          <CodeBlockCopyButton value="pnpm install" />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent>pnpm install</CodeBlockContent>
    </CodeBlock>
  ),
  play: async ({ canvas }) => {
    const copy = canvas.getByRole("button", { name: "Copy code" })
    const status = canvas.getByRole("status")
    await expect(copy).toHaveAttribute("data-slot", "code-block-copy-button")
    await expect(status).toBeEmptyDOMElement()

    await userEvent.click(copy)
    // While the clipboard is busy the button keeps focus but ignores clicks.
    await expect(copy).toHaveAccessibleName("Copying code")
    await expect(copy).toHaveAttribute("aria-disabled", "true")
    await expect(copy).toHaveFocus()
    await userEvent.click(copy)
    await userEvent.keyboard("{Enter}")
    await expect(navigator.clipboard.writeText).toHaveBeenCalledOnce()

    finishCopy()
    await waitFor(() => expect(copy).toHaveAttribute("data-copied"))
    await expect(copy).toHaveAccessibleName("Copy code")
    await expect(copy).not.toHaveAttribute("aria-disabled")
    await expect(status).toHaveTextContent("Copied")

    // The confirmation goes away by itself.
    await waitFor(() => expect(copy).not.toHaveAttribute("data-copied"), {
      timeout: 4000,
    })
    await expect(status).toBeEmptyDOMElement()
  },
}

const onCopyClick = fn()

export const CopyFollowsValue: Story = {
  beforeEach: () => {
    onCopyClick.mockClear()
    const write = spyOn(navigator.clipboard, "writeText").mockResolvedValue(
      undefined
    )
    return () => write.mockRestore()
  },
  render: function Example() {
    const [value, setValue] = useState("v1")
    return (
      <div className="grid w-56 gap-2">
        <CodeBlock size="sm">
          <CodeBlockHeader>
            <CodeBlockActions>
              <CodeBlockCopyButton value={value} onClick={onCopyClick} />
              <CodeBlockCopyButton
                value={value}
                copyLabel="Copy disabled"
                onClick={(event) => event.preventDefault()}
              />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent>{value}</CodeBlockContent>
        </CodeBlock>
        <button type="button" onClick={() => setValue("v2")}>
          Next version
        </button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const copy = canvas.getByRole("button", { name: "Copy code" })
    await userEvent.click(copy)
    await expect(onCopyClick).toHaveBeenCalledOnce()
    await expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith("v1")
    await waitFor(() => expect(copy).toHaveAttribute("data-copied"))

    // "Copied" describes the old text, so it's dropped when the text changes.
    await userEvent.click(canvas.getByRole("button", { name: "Next version" }))
    await expect(copy).not.toHaveAttribute("data-copied")
    await userEvent.click(copy)
    await expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith("v2")

    // A click handler that prevents the default cancels the copy.
    await userEvent.click(canvas.getByRole("button", { name: "Copy disabled" }))
    await expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(2)
  },
}

export const Lines: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <CodeBlock size="sm">
        <CodeBlockContent lineNumbers codeLabel="Numbered">
          {"first\n\nthird\n"}
        </CodeBlockContent>
      </CodeBlock>
      <CodeBlock size="sm">
        <CodeBlockContent codeLabel="Plain">
          {"first\nsecond\n"}
        </CodeBlockContent>
      </CodeBlock>
      <CodeBlock size="sm">
        <CodeBlockContent codeLabel="Diff">
          <CodeBlockLine variant="removed">- old</CodeBlockLine>
          <CodeBlockLine variant="added">+ new</CodeBlockLine>
          <CodeBlockLine />
        </CodeBlockContent>
      </CodeBlock>
    </div>
  ),
  play: async ({ canvas }) => {
    const lines = (name: string) => [
      ...canvas
        .getByRole("region", { name })
        .querySelectorAll<HTMLElement>('[data-slot="code-block-line"]'),
    ]

    // One line per row; the trailing newline doesn't add an empty row.
    const numbered = lines("Numbered")
    await expect(numbered.map((line) => line.textContent)).toEqual([
      "first",
      "\n",
      "third",
    ])
    await expect(
      canvas.getByRole("region", { name: "Numbered" })
    ).toHaveAttribute("data-numbered")
    await expect(
      getComputedStyle(canvas.getByRole("region", { name: "Numbered" }))
        .counterReset
    ).toBe("code-line 0")
    await expect(getComputedStyle(numbered[0]!, "::before").content).toContain(
      "counter(code-line)"
    )
    // An empty line is as tall as the others.
    await expect(numbered[1]!.getBoundingClientRect().height).toBe(
      numbered[0]!.getBoundingClientRect().height
    )

    // Without numbers the text is left as written.
    const plain = canvas.getByRole("region", { name: "Plain" })
    await expect(lines("Plain")).toHaveLength(0)
    await expect(plain).not.toHaveAttribute("data-numbered")
    await expect(plain.querySelector("code")).toHaveTextContent("first second")
    await expect(getComputedStyle(plain, "::before").content).toBe("none")

    const [removed, added, blank] = lines("Diff")
    await expect(removed).toHaveAttribute("data-variant", "removed")
    await expect(getComputedStyle(removed!).backgroundColor).not.toBe(
      getComputedStyle(added!).backgroundColor
    )
    await expect(getComputedStyle(blank!).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(blank!.getBoundingClientRect().height).toBe(
      added!.getBoundingClientRect().height
    )
  },
}

function HighlightedLines({
  label,
  language,
}: {
  label: string
  language: string
}) {
  const [value, setValue] = useState('{\n  "city": "Bangkok"\n}\n')
  const lines = useHighlightedCode(value, language)
  return (
    <div className="grid gap-2">
      <CodeBlock>
        <CodeBlockContent codeLabel={`${label} sample`}>
          {lines.map((line, index) => (
            <CodeBlockLine key={index}>{line}</CodeBlockLine>
          ))}
        </CodeBlockContent>
      </CodeBlock>
      <button type="button" onClick={() => setValue("[1,\n2")}>
        Replace {label}
      </button>
    </div>
  )
}

export const Highlighter: Story = {
  render: () => (
    <div className="grid gap-4">
      <HighlightedLines label="JSON" language=" JSON " />
      <HighlightedLines label="Klingon" language="klingon" />
    </div>
  ),
  play: async ({ canvas }) => {
    const lines = (name: string) =>
      canvas
        .getByRole("region", { name })
        .querySelectorAll('[data-slot="code-block-line"]')
    const colored = (name: string) =>
      canvas
        .getByRole("region", { name })
        .querySelectorAll('[style*="--shiki-dark"]').length

    // The name is trimmed and lower-cased; the trailing newline adds no line.
    await waitFor(() => expect(colored("JSON sample")).toBeGreaterThan(0), {
      timeout: 5000,
    })
    await expect(lines("JSON sample")).toHaveLength(3)
    // A language that isn't listed stays plain text, split into lines.
    await expect(lines("Klingon sample")).toHaveLength(3)
    await expect(colored("Klingon sample")).toBe(0)

    // Code that isn't a continuation starts over instead of keeping old lines.
    await userEvent.click(canvas.getByRole("button", { name: "Replace JSON" }))
    await waitFor(() => expect(lines("JSON sample")).toHaveLength(2))
    await expect(
      canvas.getByRole("region", { name: "JSON sample" })
    ).toHaveTextContent("[1,2")

    await expect(await loadHighlighter("klingon")).toBeNull()
    await expect(await highlightCode("x", "")).toBeNull()
    const json = (await loadHighlighter("json"))!
    const first = json.highlight('{\n\n  "note": "open')
    await expect(first.lines).toHaveLength(3)
    await expect(first.lines[1]).toBe("")
    // The state carries the open string over to the next piece of code.
    const withState = json.highlight('still text"', first.state).lines[0]
    const without = json.highlight('still text"').lines[0]
    await expect(withState).toHaveLength(1)
    await expect((without as unknown[]).length).toBeGreaterThan(1)

    const ansi = (await loadHighlighter("ANSI"))!
    const output = ansi.highlight("\u001B[32mok\u001B[0m\nplain")
    await expect(output.lines).toHaveLength(2)
    await expect(await highlightCode("{}", "json")).toHaveLength(1)
  },
}
