import { Slider } from "@base-ui/react/slider"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent } from "storybook/test"

import { Direction, useDirection } from "@athene-x/ui/components/direction"

const meta = {
  title: "Components/Direction",
  component: Direction,
} satisfies Meta<typeof Direction>

export default meta
type Story = StoryObj<typeof meta>

function Volume({ label }: { label: string }) {
  return (
    <Slider.Root defaultValue={50} data-direction={useDirection()}>
      <Slider.Control className="relative flex h-8 w-28 items-center">
        <Slider.Track className="h-1 w-full rounded-full bg-muted">
          <Slider.Thumb
            aria-label={label}
            className="size-4 rounded-full bg-primary"
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  )
}

export const LeftToRight: Story = {
  render: (args) => (
    <Direction {...args}>
      <Volume label="Volume" />
    </Direction>
  ),
  play: async ({ canvas, canvasElement }) => {
    const boundary = canvasElement.querySelector("[data-slot=direction]")!
    await expect(getComputedStyle(boundary).direction).toBe("ltr")
    await expect(boundary.querySelector("[data-direction]")).toHaveAttribute(
      "data-direction",
      "ltr"
    )
    const slider = canvas.getByRole("slider", { name: "Volume" })
    await userEvent.tab()
    await expect(slider).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveValue("51")
  },
}

export const RightToLeft: Story = {
  globals: { theme: "dark" },
  args: { direction: "rtl", render: <section className="w-36" /> },
  render: (args) => (
    <Direction {...args} lang="ar" className="bg-background">
      <Volume label="مستوى الصوت" />
      <Direction lang="en">
        <p>English transcription</p>
      </Direction>
    </Direction>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const boundary = canvasElement.querySelector("section")!
    await expect(boundary).toHaveAttribute("dir", "rtl")
    await expect(boundary.getBoundingClientRect().width).toBe(144)
    await expect(getComputedStyle(boundary).direction).toBe("rtl")
    await expect(
      getComputedStyle(canvas.getByText("English transcription")).direction
    ).toBe("ltr")
    const slider = canvas.getByRole("slider", { name: "مستوى الصوت" })
    await userEvent.tab()
    await expect(slider).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveValue("49")
  },
}
