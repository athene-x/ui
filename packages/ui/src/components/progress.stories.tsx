import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Direction } from "@athene-x/ui/components/direction"
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@athene-x/ui/components/progress"

const meta = {
  title: "Components/Progress",
  component: Progress,
  args: { value: 20 },
} satisfies Meta<typeof Progress>

export default meta
type Story = StoryObj<typeof meta>

export const Determinate: Story = {
  args: { value: 15, min: 10, max: 30 },
  render: (args) => (
    <Progress {...args} className="w-48" locale="en">
      <ProgressLabel>Importing contacts</ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Importing contacts" })
    await expect(bar).toHaveAttribute("aria-valuenow", "15")
    await expect(canvas.getByText("25%")).toBeVisible()
    const fill = bar.querySelector("[data-slot=progress-indicator]")!
    await expect(fill.getBoundingClientRect().width).toBe(48)
    await expect(fill.getBoundingClientRect().height).toBe(8)
  },
}

export const Indeterminate: Story = {
  args: { value: null, "aria-label": "Uploading" },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Uploading" })
    await expect(bar).not.toHaveAttribute("aria-valuenow")
    const style = getComputedStyle(
      bar.querySelector("[data-slot=progress-indicator]")!
    )
    await expect(style.animationName).toBe("pulse")
    await expect(style.backgroundImage).toContain("repeating-linear-gradient")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme, index) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="w-32 bg-background p-2 text-foreground"
        >
          <Progress
            value={index === 2 ? 100 : 50}
            size={(["sm", "default", "lg"] as const)[index]}
            tone={(["default", "warning", "success"] as const)[index]}
            track={
              <ProgressTrack>
                <ProgressIndicator />
              </ProgressTrack>
            }
          >
            <ProgressLabel>استيراد جهات الاتصال</ProgressLabel>
          </Progress>
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const bars = canvas.getAllByRole("progressbar", {
      name: "استيراد جهات الاتصال",
    })
    await expect(document.documentElement).toHaveClass("dark")
    await expect(bars[2]).toHaveAttribute("data-complete")
    const fills = bars.map((bar) =>
      bar.querySelector("[data-slot=progress-indicator]")!
    )
    await expect(
      fills.map((fill) => fill.getBoundingClientRect().height)
    ).toEqual([6, 8, 12])
    await expect(
      new Set(fills.map((fill) => getComputedStyle(fill).backgroundColor)).size
    ).toBe(3)
    for (const fill of fills) {
      await expect(fill.getBoundingClientRect().right).toBe(
        fill.parentElement!.getBoundingClientRect().right
      )
    }
  },
}
