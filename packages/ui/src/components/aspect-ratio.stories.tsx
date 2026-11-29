import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, spyOn, userEvent } from "storybook/test"

import { AspectRatio } from "@athene-x/ui/components/aspect-ratio"
import { Button } from "@athene-x/ui/components/button"

const meta = {
  title: "Components/AspectRatio",
  component: AspectRatio,
} satisfies Meta<typeof AspectRatio>

export default meta
type Story = StoryObj<typeof meta>

export const Ratios: Story = {
  render: () => (
    <div className="grid w-32 max-w-full gap-2">
      <AspectRatio className="bg-muted" />
      <AspectRatio ratio={16 / 9} className="bg-muted" />
      <AspectRatio ratio={4 / 5} className="bg-muted" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frames = [
      ...canvasElement.querySelectorAll("[data-slot=aspect-ratio]"),
    ]
    for (const frame of frames) {
      await expect(frame.getBoundingClientRect().width).toBe(128)
    }
    await expect(
      frames.map((frame) => frame.getBoundingClientRect().height)
    ).toEqual([128, 72, 160])
  },
}

export const MediaFrame: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div
      data-theme="editorial"
      className="w-40 bg-background p-2 text-foreground"
    >
      <AspectRatio
        ratio={16 / 9}
        render={<figure className="rounded-md" style={{ margin: 0 }} />}
        className="grid place-items-center bg-muted"
      >
        <Button variant="outline">Play</Button>
      </AspectRatio>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const frame = canvasElement.querySelector("figure")!
    await expect(document.documentElement).toHaveClass("dark")
    await expect(frame.getBoundingClientRect().height).toBe(81)
    await expect(getComputedStyle(frame).marginLeft).toBe("0px")
    await expect(getComputedStyle(frame).overflow).toBe("visible")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Play" })).toHaveFocus()
  },
}

export const Invalid: Story = {
  args: { ratio: 0, className: "w-16 bg-muted" },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  play: async ({ canvasElement }) => {
    await expect(console.warn).toHaveBeenCalledWith(
      "AspectRatio: ratio must be a positive finite number."
    )
    const frame = canvasElement.querySelector("[data-slot=aspect-ratio]")!
    await expect(frame.getBoundingClientRect().height).toBe(64)
  },
}
