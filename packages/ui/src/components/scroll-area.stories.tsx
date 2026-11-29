import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, waitFor } from "storybook/test"

import { Direction } from "@athene-x/ui/components/direction"
import { ScrollArea } from "@athene-x/ui/components/scroll-area"

const meta = {
  title: "Components/ScrollArea",
  component: ScrollArea,
} satisfies Meta<typeof ScrollArea>

export default meta
type Story = StoryObj<typeof meta>

export const Vertical: Story = {
  render: () => (
    <ScrollArea
      label="Recent activity"
      className="h-28 w-52 rounded-md border border-border"
    >
      <ul className="p-3">
        {Array.from({ length: 18 }, (_, index) => (
          <li key={index} className="py-1">
            Contact {index + 1} updated
          </li>
        ))}
      </ul>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Recent activity" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(getComputedStyle(viewport).overflowX).toBe("hidden")
    const thumb = canvasElement.querySelector("[data-slot=scroll-area-thumb]")!
    await expect(thumb.getBoundingClientRect().height).toBeGreaterThan(0)
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    await expect(getComputedStyle(viewport).boxShadow).not.toBe("none")
    const initial = getComputedStyle(thumb).transform
    viewport.scrollTo({ top: viewport.scrollHeight })
    await waitFor(async () => {
      await expect(viewport).toHaveAttribute("data-overflow-y-start")
      await expect(getComputedStyle(thumb).transform).not.toBe(initial)
    })
  },
}

export const Fits: Story = {
  render: () => (
    <ScrollArea label="Summary" orientation="both" className="h-24 w-40">
      <p>Everything fits.</p>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Summary" })
    await expect(viewport).toHaveAttribute("tabindex", "-1")
    await expect(
      canvasElement.querySelector("[data-slot=scroll-area-scrollbar]")
    ).toBeNull()
    await expect(viewport.scrollHeight).toBe(viewport.clientHeight)
  },
}

export const Both: Story = {
  render: () => (
    <ScrollArea
      label="Activity grid"
      orientation="both"
      className="h-28 w-40"
      viewportProps={{ id: "grid-viewport" }}
    >
      <div className="h-72 w-80 p-2">Activity grid</div>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Activity grid" })
    await expect(viewport).toHaveAttribute("id", "grid-viewport")
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll("[data-slot=scroll-area-scrollbar]")
      ).toHaveLength(2)
    )
    await expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth)
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="bg-background p-2 text-foreground"
        >
          <ScrollArea label={theme} orientation="horizontal" className="w-28">
            <p className="w-72 pb-3">النشاط الأخير في حساب العميل</p>
          </ScrollArea>
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const viewport = canvas.getByRole("region", { name: "bold" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-x"))
    await expect(getComputedStyle(viewport).overflowY).toBe("hidden")
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    viewport.scrollTo({ left: -80 })
    await waitFor(() =>
      expect(viewport).toHaveAttribute("data-overflow-x-start")
    )
    const tracks = [
      ...canvasElement.querySelectorAll("[data-slot=scroll-area-scrollbar]"),
    ]
    await expect(tracks).toHaveLength(3)
    await expect(
      new Set(tracks.map((track) => getComputedStyle(track).backgroundColor))
        .size
    ).toBe(3)
  },
}
