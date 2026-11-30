import { Field } from "@base-ui/react/field"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent } from "storybook/test"

import { Direction } from "@athene-x/ui/components/direction"
import { Slider } from "@athene-x/ui/components/slider"

const meta = {
  title: "Components/Slider",
  component: Slider<number | readonly number[]>,
} satisfies Meta<typeof Slider<number | readonly number[]>>

export default meta
type Story = StoryObj<typeof meta>

export const Single: Story = {
  args: { min: 10, max: 90, step: 10, "aria-label": "Session timeout" },
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole("slider", { name: "Session timeout" })
    await expect(thumb).toHaveValue("10")
    await userEvent.tab()
    await expect(thumb).toHaveFocus()
    await expect(
      getComputedStyle(thumb.closest("[data-slot=slider-thumb]")!).boxShadow
    ).not.toBe("none")
    await userEvent.keyboard("{ArrowRight}")
    await expect(thumb).toHaveValue("20")
  },
}

export const RangeInField: Story = {
  args: { defaultValue: [20, 60] },
  render: (args) => (
    <Field.Root className="grid max-w-xs gap-3">
      <Field.Label className="text-sm">ช่วงราคา</Field.Label>
      <Slider {...args} />
    </Field.Root>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "ช่วงราคา" })
    await expect(group).toBeVisible()
    await expect(canvas.getAllByRole("slider")).toHaveLength(2)
  },
}

export const Range: Story = {
  args: {
    defaultValue: [20, 60],
    minimumLabel: "ราคาต่ำสุด",
    maximumLabel: "ราคาสูงสุด",
    "aria-label": "ช่วงราคา",
    minStepsBetweenValues: 2,
    step: 5,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "ช่วงราคา" })).toBeVisible()
    const min = canvas.getByRole("slider", { name: "ราคาต่ำสุด" })
    const max = canvas.getByRole("slider", { name: "ราคาสูงสุด" })
    await userEvent.tab()
    await expect(min).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(min).toHaveValue("25")
    await expect(max).toHaveValue("60")
    await userEvent.tab()
    await expect(max).toHaveFocus()
  },
}

export const FieldLabel: Story = {
  render: () => (
    <Field.Root>
      <Field.Label>Playback speed</Field.Label>
      <Slider min={0.5} max={2} step={0.5} defaultValue={1} />
    </Field.Root>
  ),
  play: async ({ canvas }) => {
    const slider = canvas.getByRole("slider", { name: "Playback speed" })
    await expect(slider).toHaveValue("1")
    await userEvent.tab()
    await expect(slider).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveValue("1.5")
  },
}

export const Vertical: Story = {
  args: {
    orientation: "vertical",
    "aria-label": "Volume",
    defaultValue: 30,
    disabled: true,
  },
  play: async ({ canvas, canvasElement }) => {
    const thumb = canvas.getByRole("slider", { name: "Volume" })
    await expect(thumb).toBeDisabled()
    await expect(thumb).toHaveAttribute("aria-orientation", "vertical")
    const control = canvasElement.querySelector("[data-slot=slider-control]")!
    await expect(control.getBoundingClientRect().height).toBe(160)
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
          className="w-28 bg-background p-2"
        >
          <Slider
            aria-label={theme}
            size={(["sm", "default", "lg"] as const)[index]}
            defaultValue={30}
            getAriaValueText={(value) => `${value}%`}
          />
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const thumbs = canvas
      .getAllByRole("slider")
      .map((thumb) => thumb.closest("[data-slot=slider-thumb]")!)
    await expect(
      thumbs.map((thumb) => thumb.getBoundingClientRect().width)
    ).toEqual([16, 20, 24])
    await expect(
      thumbs.map((thumb) => getComputedStyle(thumb).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    const first = canvas.getByRole("slider", { name: "bold" })
    await userEvent.tab()
    await expect(first).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(first).toHaveAttribute("aria-valuetext", "29%")
  },
}
