import { Field } from "@base-ui/react/field"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent } from "storybook/test"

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

export const Keyboard: Story = {
  args: {
    defaultValue: 50,
    step: 5,
    largeStep: 20,
    valueLabel: "Brightness",
    onValueChange: fn(),
    onValueCommitted: fn(),
  },
  play: async ({ args, canvas, canvasElement }) => {
    const thumb = canvas.getByRole("slider", { name: "Brightness" })
    // A single slider is named on its thumb, so the root isn't a group.
    await expect(canvas.queryByRole("group")).toBeNull()
    await expect(
      canvasElement.querySelector("[data-slot=slider]")
    ).not.toHaveAttribute("aria-label")
    await userEvent.tab()
    await userEvent.keyboard("{End}")
    await expect(thumb).toHaveValue("100")
    await expect(args.onValueChange).toHaveBeenLastCalledWith(
      100,
      expect.anything()
    )
    await userEvent.keyboard("{ArrowRight}")
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await userEvent.keyboard("{Home}")
    await expect(thumb).toHaveValue("0")
    await userEvent.keyboard("{PageUp}")
    await expect(thumb).toHaveValue("20")
    await userEvent.keyboard("{ArrowLeft}")
    await expect(thumb).toHaveValue("15")
    await expect(args.onValueChange).toHaveBeenLastCalledWith(
      15,
      expect.anything()
    )
    await expect(args.onValueCommitted).toHaveBeenLastCalledWith(
      15,
      expect.anything()
    )
  },
}

export const Controlled: Story = {
  render: function ControlledExample() {
    const [value, setValue] = useState(40)
    return (
      <div className="grid max-w-xs gap-2">
        <Slider
          aria-label="Zoom"
          min={20}
          max={60}
          step={10}
          value={value}
          // Never lets the value go past 50.
          onValueChange={(next) => setValue(Math.min(next, 50))}
        />
        <p>Zoom: {value}%</p>
        <button type="button" onClick={() => setValue(20)}>
          Reset zoom
        </button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole("slider", { name: "Zoom" })
    await userEvent.tab()
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}")
    await expect(thumb).toHaveValue("50")
    await expect(canvas.getByText("Zoom: 50%")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Reset zoom" }))
    await expect(thumb).toHaveValue("20")
    await expect(thumb).toHaveAttribute("min", "20")
  },
}

export const ManyThumbs: Story = {
  render: () => (
    <div className="grid max-w-xs gap-6">
      <Slider aria-label="Breakpoint" defaultValue={[10, 50, 90]} />
      <Slider
        aria-label="Alert levels"
        defaultValue={[30, 70]}
        getAriaLabel={(index) => ["Warning level", "Critical level"][index]!}
        disabled
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("group", { name: "Breakpoint" })
    ).toBeVisible()
    // Past two thumbs, minimum and maximum no longer describe them.
    await expect(
      canvas
        .getAllByRole("slider", { name: /Breakpoint/ })
        .map((thumb) => thumb.getAttribute("aria-label"))
    ).toEqual(["Breakpoint 1", "Breakpoint 2", "Breakpoint 3"])
    const second = canvas.getByRole("slider", { name: "Breakpoint 2" })
    await userEvent.tab()
    await userEvent.tab()
    await expect(second).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(second).toHaveValue("49")

    const warning = canvas.getByRole("slider", { name: "Warning level" })
    await expect(warning).toBeDisabled()
    await expect(
      canvas.getByRole("slider", { name: "Critical level" })
    ).toHaveValue("70")
    await userEvent.tab()
    await expect(warning).not.toHaveFocus()
  },
}
