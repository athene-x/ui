import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, spyOn, userEvent, waitFor } from "storybook/test"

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
