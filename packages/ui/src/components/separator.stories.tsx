import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { expect } from "storybook/test"

import { Separator } from "@athene-x/ui/components/separator"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Separator",
  component: Separator,
} satisfies Meta<typeof Separator>

export default meta
type Story = StoryObj<typeof meta>

export const Horizontal: Story = {
  render: (args) => (
    <div className="w-24 max-w-full">
      <p>Account</p>
      <Separator {...args} />
      <p>Billing</p>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const separator = canvas.getByRole("separator")
    await expect(separator).toHaveAttribute("aria-orientation", "horizontal")
    await expect(separator.getBoundingClientRect().height).toBe(1)
    await expect(separator.getBoundingClientRect().width).toBe(96)
    await expect(separator).not.toHaveAttribute("tabindex")
  }),
}

export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <div className="flex h-9 items-center gap-2">
      <span>Plans</span>
      <Separator {...args} />
      <span>Invoices</span>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const separator = canvas.getByRole("separator")
    await expect(separator).toHaveAttribute("aria-orientation", "vertical")
    await expect(separator.getBoundingClientRect().width).toBe(1)
    await expect(separator.getBoundingClientRect().height).toBe(36)
  }),
}

export const Decorative: Story = {
  args: { decorative: true, render: <span className="block" /> },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("separator")).toBeNull()
    const separator = canvasElement.querySelector("[data-slot=separator]")!
    await expect(separator).not.toHaveAttribute("role")
    await expect(separator.tagName).toBe("SPAN")
    await expect(separator).toHaveAttribute("aria-hidden", "true")
    await expect(separator).not.toHaveAttribute("aria-orientation")
    await expect(separator.getBoundingClientRect().height).toBe(1)
  }),
}

// `decorative` wins over a `role`, `aria-orientation` or `aria-hidden` of the
// caller's: a decorative line is hidden from assistive technology.
export const DecorativeWinsOverRole: Story = {
  args: {
    decorative: true,
    role: "separator",
    "aria-orientation": "vertical",
    "aria-hidden": false,
  },
  render: (args) => (
    <div className="flex h-9 items-center gap-2">
      <span>Plans</span>
      <Separator {...args} orientation="vertical" />
      <span>Invoices</span>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const separator = canvasElement.querySelector("[data-slot=separator]")!
    await expect(separator).not.toHaveAttribute("role")
    await expect(separator).not.toHaveAttribute("aria-orientation")
    await expect(separator).toHaveAttribute("aria-hidden", "true")
    // Base UI still sets the orientation the classes read.
    await expect(separator).toHaveAttribute("data-orientation", "vertical")
    await expect(separator.getBoundingClientRect().width).toBe(1)
    await expect(separator.getBoundingClientRect().height).toBe(36)
  }),
}

export const CustomElement: Story = {
  args: {
    id: "plans-divider",
    className: "my-2",
    render: <hr id="section-rule" className="border-0" />,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const separator = canvas.getByRole("separator")
    await expect(separator.tagName).toBe("HR")
    await expect(separator).toHaveAttribute("data-slot", "separator")
    // The render element's own props win; class names are merged.
    await expect(separator).toHaveAttribute("id", "section-rule")
    await expect(separator).toHaveClass("my-2", "border-0", "bg-border")
    await expect(separator.getBoundingClientRect().height).toBe(1)
    await expect(getComputedStyle(separator).marginTop).toBe("8px")
  }),
}

// Upstream's separator, copied from its separator.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: separator Separator
function UpstreamSeparator({
  className,
  orientation = "horizontal",
  ...props
}: SeparatorPrimitive.Props) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamCases = [
  { orientation: "horizontal", render: undefined },
  { orientation: "vertical", render: undefined },
  { orientation: "horizontal", render: <hr className="border-0" /> },
  { orientation: "horizontal", render: <span className="block" /> },
] as const

/**
 * Runs in every style. With upstream's props only, Separator renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box.
 */
export const SeparatorMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ orientation, render }, index) => (
        <div
          key={index}
          className="grid grid-cols-[10rem_10rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="flex h-9 flex-col">
            <Separator orientation={orientation} render={render} />
          </div>
          <div data-testid={`upstream-${index}`} className="flex h-9 flex-col">
            <UpstreamSeparator orientation={orientation} render={render} />
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { orientation }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      const name = `${orientation} ${index}`
      await expect(ours.childNodes, name).toHaveLength(1)
      const separator = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(separator.tagName, name).toBe(upstream.tagName)
      await expect(separator.className, name).toBe(upstream.className)
      for (const attribute of upstream.getAttributeNames()) {
        await expect(separator.getAttribute(attribute), name).toBe(
          upstream.getAttribute(attribute)
        )
      }
      await expect(new Set(separator.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-4">
      {([false, true] as const).map((decorative) => (
        <div key={String(decorative)} className="grid gap-2">
          <p>{decorative ? "Decorative" : "Separator"}</p>
          <Separator decorative={decorative} />
          <div className="flex h-9 items-center gap-2">
            <span>Plans</span>
            <Separator decorative={decorative} orientation="vertical" />
            <span>Invoices</span>
          </div>
        </div>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
