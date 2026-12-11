import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Separator } from "@athene-x/ui/components/separator"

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
  play: async ({ canvas }) => {
    const separator = canvas.getByRole("separator")
    await expect(separator).toHaveAttribute("aria-orientation", "horizontal")
    await expect(separator.getBoundingClientRect().height).toBe(1)
    await expect(separator.getBoundingClientRect().width).toBe(96)
    await expect(separator).not.toHaveAttribute("tabindex")
  },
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
  play: async ({ canvas }) => {
    const separator = canvas.getByRole("separator")
    await expect(separator).toHaveAttribute("aria-orientation", "vertical")
    await expect(separator.getBoundingClientRect().width).toBe(1)
    await expect(separator.getBoundingClientRect().height).toBe(36)
  },
}

export const Decorative: Story = {
  args: { decorative: true, render: <span className="block" /> },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("separator")).toBeNull()
    const separator = canvasElement.querySelector("[data-slot=separator]")!
    await expect(separator.tagName).toBe("SPAN")
    await expect(separator).toHaveAttribute("aria-hidden", "true")
    await expect(separator).not.toHaveAttribute("aria-orientation")
    await expect(separator.getBoundingClientRect().height).toBe(1)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: (args) => (
    <div className="grid gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <Separator {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const separators = canvas.getAllByRole("separator")
    await expect(
      separators.map((line) => line.getBoundingClientRect().height)
    ).toEqual([2, 1, 1])
    await expect(
      new Set(separators.map((line) => getComputedStyle(line).backgroundColor))
        .size
    ).toBe(3)
  },
}

export const CustomElement: Story = {
  args: {
    id: "plans-divider",
    className: "my-2",
    render: <hr id="section-rule" className="border-0" />,
  },
  play: async ({ canvas }) => {
    const separator = canvas.getByRole("separator")
    await expect(separator.tagName).toBe("HR")
    await expect(separator).toHaveAttribute("data-slot", "separator")
    // The render element's own props win; class names are merged.
    await expect(separator).toHaveAttribute("id", "section-rule")
    await expect(separator).toHaveClass("my-2", "border-0", "bg-border")
    await expect(separator.getBoundingClientRect().height).toBe(1)
    await expect(getComputedStyle(separator).marginTop).toBe("8px")
  },
}
