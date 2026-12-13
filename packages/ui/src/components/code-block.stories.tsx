import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { useState } from "react"
import * as React from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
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
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { highlightCode, loadHighlighter } from "@athene-x/ui/lib/highlighter"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Code Block",
  component: CodeBlock,
} satisfies Meta<typeof CodeBlock>

export default meta
type Story = StoryObj<typeof meta>

const source =
  "const order = 34\n\nconst filename = 'customer-notification-preferences.json'\n"

const slot = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)

const copyStatus = (root: ParentNode) => slot(root, "code-block-copy-status")

const liveText = (button: Element) => button.nextElementSibling!

// Upstream's own colours are under axe's contrast in these two styles: muted
// text on their muted block, and `destructive` text on its tint.
const lowContrast = ["luma", "rhea"].includes(__ATHENE_STYLE__)

/** Replaces `writeText` for one story; returns the cleanup. */
function mockClipboard(result: () => Promise<void>) {
  return () => {
    const write = spyOn(navigator.clipboard, "writeText").mockImplementation(
      result
    )
    return () => write.mockRestore()
  }
}

export const CopyWithLineNumbers: Story = {
  beforeEach: mockClipboard(() => Promise.resolve()),
  render: () => (
    <CodeBlock className="w-56 max-w-full">
      <CodeBlockHeader>
        <CodeBlockTitle>order.js</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={source} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers startLine={10} codeLabel="Code sample">
        {source}
      </CodeBlockContent>
      {!lowContrast && (
        <CodeBlockFooter>Customer export example</CodeBlockFooter>
      )}
    </CodeBlock>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const copy = canvas.getByRole("button", { name: "Copy" })
    const code = canvas.getByRole("region", { name: "Code sample" })
    await expect(code.tagName).toBe("PRE")
    await expect(getComputedStyle(code).counterReset).toBe("line 9")
    await expect(code.scrollWidth).toBeGreaterThan(code.clientWidth)
    await userEvent.tab()
    await expect(copy).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(navigator.clipboard.writeText).toHaveBeenCalledWith(source)
    await waitFor(() => expect(copy).toHaveAttribute("data-copied"))
    await expect(copy).toHaveAccessibleName("Copied")
    await expect(liveText(copy)).toHaveTextContent("Copied")
    await userEvent.tab()
    await expect(code).toHaveFocus()
    await waitFor(() =>
      expect(getComputedStyle(code.parentElement!).boxShadow).not.toBe("none")
    )
  }),
}

/** `codeLabel` names the `pre`; without it the `pre` is upstream's. */
export const CodeLabel: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      <CodeBlock data-testid="named">
        <CodeBlockContent codeLabel="ตัวอย่างโค้ด">{"{}"}</CodeBlockContent>
      </CodeBlock>
      <CodeBlock data-testid="empty">
        <CodeBlockContent codeLabel="Empty example" />
      </CodeBlock>
      <CodeBlock data-testid="caller">
        <CodeBlockContent codeLabel="Ours" aria-label="Theirs">
          {"{}"}
        </CodeBlockContent>
      </CodeBlock>
      <CodeBlock data-testid="bare">
        <CodeBlockContent>{"{}"}</CodeBlockContent>
      </CodeBlock>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const code = (id: string) =>
      slot(canvas.getByTestId(id), "code-block-content")!
    for (const [id, name] of [
      ["named", "ตัวอย่างโค้ด"],
      ["empty", "Empty example"],
      ["caller", "Theirs"],
    ] as const) {
      await expect(canvas.getByRole("region", { name })).toBe(code(id))
    }
    await expect(code("bare")).not.toHaveAttribute("aria-label")
    await expect(code("bare")).not.toHaveAttribute("role")
    await expect(code("named")).not.toHaveAttribute("codeLabel")
  }),
}

export const CopyLabels: Story = {
  beforeEach: mockClipboard(() => Promise.resolve()),
  render: () => (
    <CodeBlock className="w-56">
      <CodeBlockHeader>
        <CodeBlockCopyButton
          value="{}"
          copyLabel="คัดลอกโค้ด"
          copiedLabel="คัดลอกแล้ว"
        />
        <CodeBlockCopyButton value="{}" aria-label="Mine" />
      </CodeBlockHeader>
    </CodeBlock>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const copy = canvas.getByRole("button", { name: "คัดลอกโค้ด" })
    const own = canvas.getByRole("button", { name: "Mine" })
    await expect(liveText(copy)).toBeEmptyDOMElement()
    await userEvent.click(copy)
    await waitFor(() => expect(copy).toHaveAccessibleName("คัดลอกแล้ว"))
    await expect(liveText(copy)).toHaveTextContent("คัดลอกแล้ว")
    await userEvent.click(own)
    await waitFor(() => expect(own).toHaveAttribute("data-copied"))
    await expect(own).toHaveAccessibleName("Mine")
  }),
}

/**
 * A failed copy shows `errorLabel` and leaves the button usable; without the
 * label there is no status element, as upstream. An empty `value` stays
 * clickable, as upstream.
 */
export const FailureAndEmpty: Story = {
  beforeEach: mockClipboard(() =>
    Promise.reject(new Error("Clipboard unavailable"))
  ),
  render: () => (
    <div className="grid w-56 gap-3">
      <CodeBlock data-testid="bare">
        <CodeBlockHeader>
          <CodeBlockCopyButton value="{}" copyLabel="Copy without status" />
        </CodeBlockHeader>
      </CodeBlock>
      <CodeBlock data-testid="labelled" size="sm" variant="destructive">
        <CodeBlockHeader>
          <CodeBlockCopyButton
            value="{}"
            copyLabel="คัดลอกโค้ด"
            errorLabel="คัดลอกไม่สำเร็จ"
          />
        </CodeBlockHeader>
        <CodeBlockContent wrap>
          <CodeBlockLine variant="removed">{"{}"}</CodeBlockLine>
        </CodeBlockContent>
      </CodeBlock>
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockCopyButton
            value="{}"
            copyLabel="Copy with wait"
            copyingLabel="Copying"
          />
        </CodeBlockHeader>
      </CodeBlock>
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockCopyButton value="" copyLabel="Copy empty example" />
        </CodeBlockHeader>
        <CodeBlockContent />
      </CodeBlock>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Copy empty example" })
    ).toBeEnabled()
    const bare = canvas.getByTestId("bare")
    const labelled = canvas.getByTestId("labelled")
    await userEvent.click(
      canvas.getByRole("button", { name: "Copy without status" })
    )
    const copy = canvas.getByRole("button", { name: "คัดลอกโค้ด" })
    const status = copyStatus(labelled)!
    // In the page before it has anything to announce.
    await expect(status).toBeEmptyDOMElement()
    await expect(status).toHaveAttribute("aria-live", "polite")
    await userEvent.click(copy)
    await waitFor(() => expect(status).toHaveTextContent("คัดลอกไม่สำเร็จ"))
    await expect(status).toBeVisible()
    await expect(status.getBoundingClientRect().width).toBeGreaterThan(1)
    await expect(copyStatus(bare)).toBeNull()
    await expect(copy).toBeEnabled()
    await expect(copy).not.toHaveAttribute("data-copied")
    await userEvent.click(copy)
    await expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(3)
    // A failed wait gives the button back, with no `errorLabel` too.
    const waiting = canvas.getByRole("button", { name: "Copy with wait" })
    await userEvent.click(waiting)
    await waitFor(() => expect(waiting).not.toHaveAttribute("aria-disabled"))
    await expect(waiting).toHaveAccessibleName("Copy with wait")
    // The message goes away by itself.
    await waitFor(() => expect(status).toBeEmptyDOMElement(), { timeout: 4000 })
  }),
}

let finishCopy: () => void = () => {}

/**
 * With `copyingLabel` the button is named for the wait, keeps focus and takes
 * no clicks; without it the button is upstream's.
 */
export const CopyInProgress: Story = {
  beforeEach: mockClipboard(
    () => new Promise<void>((resolve) => (finishCopy = resolve))
  ),
  render: () => (
    <CodeBlock size="sm" className="w-56">
      <CodeBlockHeader>
        <CodeBlockActions>
          <CodeBlockCopyButton value="npm ci" copyLabel="Copy plain" />
          <CodeBlockCopyButton
            value="pnpm install"
            copyingLabel="Copying code"
          />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent>pnpm install</CodeBlockContent>
    </CodeBlock>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const write = navigator.clipboard.writeText
    const plain = canvas.getByRole("button", { name: "Copy plain" })
    await userEvent.click(plain)
    await userEvent.click(plain)
    await expect(write).toHaveBeenCalledTimes(2)
    await expect(plain).toHaveAccessibleName("Copy plain")
    await expect(plain).not.toHaveAttribute("aria-disabled")

    const copy = canvas.getByRole("button", { name: "Copy" })
    await userEvent.click(copy)
    await expect(copy).toHaveAccessibleName("Copying code")
    await expect(copy).toHaveAttribute("aria-disabled", "true")
    await expect(copy).toHaveFocus()
    await userEvent.click(copy)
    await userEvent.keyboard("{Enter}")
    await expect(write).toHaveBeenCalledTimes(3)

    finishCopy()
    await waitFor(() => expect(copy).toHaveAttribute("data-copied"))
    await expect(copy).toHaveAccessibleName("Copied")
    await expect(copy).not.toHaveAttribute("aria-disabled")
    await expect(liveText(copy)).toHaveTextContent("Copied")
    // The confirmation goes away by itself.
    await waitFor(() => expect(copy).not.toHaveAttribute("data-copied"), {
      timeout: 4000,
    })
    await expect(liveText(copy)).toBeEmptyDOMElement()
  }),
}

const onCopyClick = fn()

export const CopyFollowsValue: Story = {
  beforeEach: () => {
    onCopyClick.mockClear()
    return mockClipboard(() => Promise.resolve())()
  },
  render: function Example() {
    const [value, setValue] = useState("v1")
    return (
      <div className="grid w-56 gap-2">
        <CodeBlock size="sm">
          <CodeBlockHeader>
            <CodeBlockActions>
              <CodeBlockCopyButton
                value={value}
                onClick={onCopyClick}
                resetOnValueChange
              />
              <CodeBlockCopyButton value={value} copyLabel="Copy as upstream" />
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const copy = canvas.getByRole("button", { name: "Copy" })
    await userEvent.click(copy)
    await expect(onCopyClick).toHaveBeenCalledOnce()
    await expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith("v1")
    await waitFor(() => expect(copy).toHaveAttribute("data-copied"))
    const upstream = canvas.getByRole("button", { name: "Copy as upstream" })
    await userEvent.click(upstream)
    await waitFor(() => expect(upstream).toHaveAttribute("data-copied"))
    await expect(copy).not.toHaveAttribute("resetOnValueChange")

    // "Copied" describes the old text, so it's dropped when the text changes.
    await userEvent.click(canvas.getByRole("button", { name: "Next version" }))
    await expect(copy).not.toHaveAttribute("data-copied")
    await expect(copy).toHaveAccessibleName("Copy")
    // Without the prop "Copied" stays for its two seconds, as upstream's.
    await expect(upstream).toHaveAttribute("data-copied")
    await expect(upstream).toHaveAccessibleName("Copied")
    await userEvent.click(copy)
    await expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith("v2")
  }),
}

let pendingWrites: (() => void)[] = []

/**
 * Upstream's props only, ours beside upstream's: an older write that succeeds
 * while a newer one is pending shows "Copied", and a missing
 * `navigator.clipboard` throws. With `errorLabel` it shows the message instead.
 */
export const CopyAsUpstream: Story = {
  beforeEach: () => {
    pendingWrites = []
    return mockClipboard(
      () => new Promise<void>((resolve) => pendingWrites.push(resolve))
    )()
  },
  render: () => (
    <CodeBlock className="w-64">
      <CodeBlockHeader>
        <CodeBlockCopyButton value="{}" copyLabel="Ours" />
        <UpstreamCodeBlockCopyButton value="{}" data-testid="theirs" />
        <CodeBlockCopyButton
          value="{}"
          copyLabel="Ours with status"
          errorLabel="Could not copy"
        />
      </CodeBlockHeader>
    </CodeBlock>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const ours = canvas.getByRole("button", { name: "Ours" })
    const theirs = canvas.getByTestId("theirs")
    for (const button of [theirs, ours]) {
      pendingWrites = []
      await userEvent.click(button)
      await userEvent.click(button)
      await expect(pendingWrites).toHaveLength(2)
      await expect(button).not.toHaveAttribute("data-copied")
      pendingWrites[0]!()
      await waitFor(() => expect(button).toHaveAttribute("data-copied"))
    }

    const errors: string[] = []
    const catchError = (event: ErrorEvent) => {
      event.preventDefault()
      errors.push(event.message)
    }
    window.addEventListener("error", catchError)
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    })
    try {
      theirs.click()
      await expect(errors).toHaveLength(1)
      ours.click()
      await expect(errors).toHaveLength(2)
      const status = canvas.getByRole("button", { name: "Ours with status" })
      status.click()
      await waitFor(() =>
        expect(copyStatus(status.parentElement!)).toHaveTextContent(
          "Could not copy"
        )
      )
      await expect(errors).toHaveLength(2)
    } finally {
      Reflect.deleteProperty(navigator, "clipboard")
      window.removeEventListener("error", catchError)
    }
  }),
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
          <CodeBlockLine variant="removed">old</CodeBlockLine>
          <CodeBlockLine variant="added">new</CodeBlockLine>
          <CodeBlockLine />
        </CodeBlockContent>
      </CodeBlock>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const code = (name: string) => canvas.getByRole("region", { name })
    const lines = (name: string) => [
      ...code(name).querySelectorAll<HTMLElement>(
        "[data-slot=code-block-line]"
      ),
    ]

    // One line per row; the trailing newline doesn't add an empty row.
    const numbered = lines("Numbered")
    await expect(numbered.map((line) => line.textContent)).toEqual([
      "first",
      "\n",
      "third",
    ])
    await expect(code("Numbered")).toHaveAttribute("data-numbered")
    await expect(getComputedStyle(code("Numbered")).counterReset).toBe("line 0")
    await expect(getComputedStyle(numbered[0]!, "::before").content).toContain(
      "counter(line)"
    )
    // An empty line is as tall as the others.
    await expect(numbered[1]!.getBoundingClientRect().height).toBe(
      numbered[0]!.getBoundingClientRect().height
    )

    // Without numbers the text is left as written.
    await expect(lines("Plain")).toHaveLength(0)
    await expect(code("Plain")).not.toHaveAttribute("data-numbered")
    await expect(code("Plain").querySelector("code")).toHaveTextContent(
      "first second"
    )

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
  }),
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
      <HighlightedLines label="JSON" language="JSON" />
      <HighlightedLines label="Klingon" language="klingon" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const code = (name: string) => canvas.getByRole("region", { name })
    const lines = (name: string) =>
      code(name).querySelectorAll("[data-slot=code-block-line]")
    const colored = (name: string) =>
      code(name).querySelectorAll('[style*="--shiki-dark"]').length

    // The name is lower-cased; the trailing newline adds no line.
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
    await expect(code("JSON sample")).toHaveTextContent("[1,2")

    await expect(await loadHighlighter("klingon")).toBeNull()
    await expect(await highlightCode("x", "")).toBeNull()
    const json = (await loadHighlighter("json"))!
    const first = json.highlight('{\n\n  "note": "open')
    await expect(first.lines).toHaveLength(3)
    await expect(first.lines[1]).toEqual([])
    // The state carries the open string over to the next piece of code.
    const withState = json.highlight('still text"', first.state).lines[0]
    const without = json.highlight('still text"').lines[0]
    await expect(withState).toHaveLength(1)
    await expect((without as unknown[]).length).toBeGreaterThan(1)

    const ansi = (await loadHighlighter("ANSI"))!
    const output = ansi.highlight("\u001B[32mok\u001B[0m\nplain")
    await expect(output.lines).toHaveLength(2)
    await expect(await highlightCode("{}", "json")).toHaveLength(1)
  }),
}

/**
 * In every style: the error message is small destructive text, in both
 * variants, beside the header's button and over the code.
 */
export const CopyStatusInEveryStyle: Story = {
  beforeEach: mockClipboard(() => Promise.reject(new Error("Unavailable"))),
  render: () => (
    <div className="grid w-64 gap-3">
      {(["default", "destructive"] as const).map((variant) => (
        <CodeBlock key={variant} variant={variant}>
          <CodeBlockHeader>
            <CodeBlockActions>
              <CodeBlockCopyButton
                value="{}"
                copyLabel={`Copy ${variant}`}
                errorLabel="Could not copy"
              />
            </CodeBlockActions>
          </CodeBlockHeader>
        </CodeBlock>
      ))}
      <CodeBlock>
        <CodeBlockActions>
          <CodeBlockCopyButton
            value="{}"
            copyLabel="Copy floating"
            errorLabel="Could not copy"
          />
        </CodeBlockActions>
        <CodeBlockContent>{"const floating = true"}</CodeBlockContent>
      </CodeBlock>
      <span
        data-testid="destructive"
        className="text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]"
      >
        reference
      </span>
    </div>
  ),
  play: async ({ canvas }) => {
    const buttons = ["default", "destructive", "floating"].map((name) =>
      canvas.getByRole("button", { name: `Copy ${name}` })
    )
    for (const button of buttons) {
      await userEvent.click(button)
      const status = copyStatus(button.parentElement!)!
      await waitFor(() => expect(status).toHaveTextContent("Could not copy"))
      const style = getComputedStyle(status)
      await expect(style.fontSize).toBe("12px")
      await expect(style.color).toBe(
        getComputedStyle(canvas.getByTestId("destructive")).color
      )
    }
    const [header, , floating] = buttons.map((button) =>
      getComputedStyle(copyStatus(button.parentElement!)!)
    )
    await expect(header!.backgroundColor).toBe("rgba(0, 0, 0, 0)")
    await expect(floating!.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
  },
}

export const CopyStatusDark = inDark(CopyStatusInEveryStyle)

/** Other line variants only in `default`: upstream's are under axe's contrast in `destructive`. */
export const Matrix: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      {(lowContrast
        ? (["default"] as const)
        : (["default", "destructive"] as const)
      ).flatMap((variant) =>
        (["default", "sm"] as const).map((size) => (
          <CodeBlock key={`${variant}-${size}`} variant={variant} size={size}>
            <CodeBlockHeader>
              <CodeBlockTitle>
                {variant} {size}
              </CodeBlockTitle>
              <CodeBlockActions>
                <CodeBlockCopyButton value="{}" errorLabel="Could not copy" />
              </CodeBlockActions>
            </CodeBlockHeader>
            <CodeBlockContent lineNumbers codeLabel={`${variant} ${size}`}>
              <CodeBlockLine>default</CodeBlockLine>
              {variant === "default" &&
                (["added", "removed", "highlighted"] as const).map((line) => (
                  <CodeBlockLine key={line} variant={line}>
                    {line}
                  </CodeBlockLine>
                ))}
            </CodeBlockContent>
            {!lowContrast && <CodeBlockFooter>Footer</CodeBlockFooter>}
          </CodeBlock>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: code-block codeBlockVariants CodeBlock CodeBlockHeader CodeBlockTitle CodeBlockActions CodeBlockCopyButton CodeBlockContent codeBlockLineVariants CodeBlockLine CodeBlockFooter
const upstreamCodeBlockVariants = cva(
  "cn-code-block group/code-block relative flex w-full min-w-0 flex-col overflow-hidden",
  {
    variants: {
      variant: {
        default: "cn-code-block-variant-default",
        destructive: "cn-code-block-variant-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

// oxfmt-ignore
function UpstreamCodeBlock({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamCodeBlockVariants> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="code-block"
      data-variant={variant}
      data-size={size}
      className={cn(upstreamCodeBlockVariants({ variant }), className)}
      {...props}
    />
  )
}

function UpstreamCodeBlockHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-header"
      className={cn(
        "cn-code-block-header flex min-w-0 shrink-0 items-center *:has-[>[data-slot=code-block-title]]:min-w-0",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCodeBlockTitle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-title"
      className={cn(
        "cn-code-block-title min-w-0 truncate [&_svg]:pointer-events-none [&_svg]:inline-block [&_svg]:align-middle",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCodeBlockActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-actions"
      className={cn(
        "cn-code-block-actions ms-auto flex shrink-0 items-center [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:transition-opacity [[data-slot=code-block]>&]:group-focus-within/code-block:opacity-100 [[data-slot=code-block]>&]:group-hover/code-block:opacity-100 [[data-slot=code-block]>&]:pointer-coarse:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCodeBlockCopyButton({
  value,
  variant = "ghost",
  size = "icon-xs",
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button> & { value: string }) {
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) {
      return
    }

    const timeout = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timeout)
  }, [copied])

  return (
    <>
      <Button
        data-slot="code-block-copy-button"
        data-copied={copied || undefined}
        variant={variant}
        size={size}
        aria-label={copied ? "Copied" : "Copy"}
        className={cn("cn-code-block-copy-button", className)}
        onClick={(event) => {
          onClick?.(event)
          navigator.clipboard
            .writeText(value)
            .then(() => setCopied(true))
            .catch(() => {})
        }}
        {...props}
      >
        {copied ? (
          <IconPlaceholder
            lucide="CheckIcon"
            tabler="IconCheck"
            hugeicons="Tick02Icon"
            phosphor="CheckIcon"
            remixicon="RiCheckLine"
          />
        ) : (
          <IconPlaceholder
            lucide="CopyIcon"
            tabler="IconCopy"
            hugeicons="Copy01Icon"
            phosphor="CopyIcon"
            remixicon="RiFileCopyLine"
          />
        )}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  )
}

function UpstreamCodeBlockContent({
  className,
  children,
  style,
  wrap = false,
  lineNumbers = false,
  startLine = 1,
  ...props
}: React.ComponentProps<"pre"> & {
  wrap?: boolean
  lineNumbers?: boolean
  startLine?: number
}) {
  return (
    <pre
      data-slot="code-block-content"
      data-wrap={wrap || undefined}
      data-numbered={lineNumbers || undefined}
      dir="ltr"
      tabIndex={0}
      style={{ counterReset: `line ${startLine - 1}`, ...style }}
      className={cn(
        "cn-code-block-content min-h-0 min-w-0 scroll-fade-x scrollbar-thin overflow-auto text-start font-mono outline-none data-wrap:scroll-fade-y data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap",
        className
      )}
      {...props}
    >
      <code
        data-slot="code-block-code"
        className="cn-code-block-code grid min-h-lh min-w-max content-start in-data-numbered:grid-cols-[auto_1fr] in-data-wrap:min-w-0"
      >
        {lineNumbers && typeof children === "string"
          ? children
              .replace(/\n$/, "")
              .split("\n")
              .map((line, index) => (
                <UpstreamCodeBlockLine key={index}>
                  {line}
                </UpstreamCodeBlockLine>
              ))
          : children}
      </code>
    </pre>
  )
}

const upstreamCodeBlockLineVariants = cva(
  "cn-code-block-line relative block min-h-lh after:absolute after:top-0 after:select-none in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_'']",
  {
    variants: {
      variant: {
        default: "cn-code-block-line-variant-default",
        added: "cn-code-block-line-variant-added",
        removed: "cn-code-block-line-variant-removed",
        highlighted: "cn-code-block-line-variant-highlighted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function UpstreamCodeBlockLine({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof upstreamCodeBlockLineVariants>) {
  // An empty line holds a newline so copying a selection keeps blank lines.
  const empty =
    children === undefined ||
    children === null ||
    children === "" ||
    (Array.isArray(children) && children.length === 0)

  return (
    <span
      data-slot="code-block-line"
      data-variant={variant}
      className={cn(upstreamCodeBlockLineVariants({ variant }), className)}
      {...props}
    >
      <span data-slot="code-block-line-content" className="min-w-0">
        {empty ? "\n" : children}
      </span>
    </span>
  )
}

function UpstreamCodeBlockFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-footer"
      className={cn(
        "cn-code-block-footer flex min-w-0 shrink-0 items-center",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const OURS = {
  Root: CodeBlock,
  Header: CodeBlockHeader,
  Title: CodeBlockTitle,
  Actions: CodeBlockActions,
  Copy: CodeBlockCopyButton,
  Content: CodeBlockContent,
  Line: CodeBlockLine,
  Footer: CodeBlockFooter,
}
const THEIRS = {
  Root: UpstreamCodeBlock,
  Header: UpstreamCodeBlockHeader,
  Title: UpstreamCodeBlockTitle,
  Actions: UpstreamCodeBlockActions,
  Copy: UpstreamCodeBlockCopyButton,
  Content: UpstreamCodeBlockContent,
  Line: UpstreamCodeBlockLine,
  Footer: UpstreamCodeBlockFooter,
}

/**
 * Upstream's props only, every part, variant, size and line variant, at rest
 * and after a copy: the same look and the same attributes.
 */
export const CodeBlockMatchesUpstream: Story = {
  beforeEach: mockClipboard(() => Promise.resolve()),
  // Hidden from axe: upstream's own colours are not ours to check here.
  render: () => (
    <div className="flex items-start gap-4" aria-hidden="true" inert>
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-72 gap-2"
        >
          {(["default", "destructive"] as const).flatMap((variant) =>
            (["default", "sm"] as const).map((size) => (
              <parts.Root
                key={`${variant}-${size}`}
                variant={variant}
                size={size}
              >
                <parts.Header>
                  <parts.Title>order.js</parts.Title>
                  <parts.Actions>
                    <parts.Copy value={source} />
                  </parts.Actions>
                </parts.Header>
                <parts.Content>
                  {(
                    ["default", "added", "removed", "highlighted"] as const
                  ).map((line) => (
                    <parts.Line key={line} variant={line}>
                      {line}
                    </parts.Line>
                  ))}
                </parts.Content>
                <parts.Footer>Footer</parts.Footer>
              </parts.Root>
            ))
          )}
          <parts.Root>
            <parts.Actions>
              <parts.Copy value="{}" variant="outline" size="icon-sm" />
            </parts.Actions>
            <parts.Content lineNumbers wrap startLine={3}>
              {source}
            </parts.Content>
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    // A snapshot does not see attributes, so compare them too.
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("*")].map(
        (part) =>
          `${part.tagName} ${[...part.attributes]
            .map(({ name, value }) =>
              name === "id" ? name : `${name}=${value}`
            )
            .join(" ")} ${part.children.length ? "" : part.textContent}`
      )
    const compare = async () => {
      await waitFor(() => expectSameSnapshot(snapshot(ours), snapshot(theirs)))
      await expect(attributes(ours)).toEqual(attributes(theirs))
    }
    await compare()
    const copies = [ours, theirs].map((root) =>
      slot(root, "code-block-copy-button")!
    )
    for (const copy of copies) copy.click()
    await waitFor(async () => {
      for (const copy of copies) {
        await expect(copy).toHaveAttribute("data-copied")
      }
    })
    await compare()
  },
}
