import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Skeleton } from "@athene-x/ui/components/skeleton"

const meta = {
  title: "Components/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Shapes: Story = {
  render: () => (
    <div className="grid w-32 gap-2">
      <Skeleton variant="circle" />
      <Skeleton variant="text" className="w-3/4" />
      <Skeleton />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [circle, text, block] = [
      ...canvasElement.querySelectorAll("[data-slot=skeleton]"),
    ]
    await expect(circle!.getBoundingClientRect().width).toBe(40)
    await expect(getComputedStyle(circle!).borderRadius).not.toBe("0px")
    await expect(text!.getBoundingClientRect().height).toBe(16)
    await expect(text!.getBoundingClientRect().width).toBe(96)
    await expect(block!.getBoundingClientRect().height).toBe(80)
  },
}

export const Loading: Story = {
  render: () => (
    <div>
      <output>Loading customer details</output>
      <div aria-busy="true" className="flex w-32 items-center gap-2">
        <Skeleton variant="circle" className="size-8" />
        <Skeleton variant="text" className="w-auto min-w-0 flex-1" />
      </div>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Loading customer details"
    )
    for (const placeholder of canvasElement.querySelectorAll(
      "[data-slot=skeleton]"
    )) {
      await expect(placeholder).toHaveAttribute("aria-hidden", "true")
      await expect(getComputedStyle(placeholder).animationName).toBe("pulse")
      await expect(placeholder).toHaveClass("motion-safe:animate-pulse")
    }
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  args: { render: <span className="h-6" /> },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-16 bg-background p-2">
          <Skeleton {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const placeholders = [
      ...canvasElement.querySelectorAll("[data-slot=skeleton]"),
    ]
    for (const placeholder of placeholders) {
      await expect(placeholder.tagName).toBe("SPAN")
      await expect(placeholder.getBoundingClientRect().height).toBe(24)
      await expect(placeholder.getBoundingClientRect().width).toBe(48)
    }
    await expect(
      new Set(
        placeholders.map((line) => getComputedStyle(line).backgroundColor)
      ).size
    ).toBe(3)
  },
}
