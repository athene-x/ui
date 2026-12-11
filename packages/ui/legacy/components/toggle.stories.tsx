import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconLayoutRows } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Toggle } from "@athene-x/ui/components/toggle"

const meta = {
  title: "Components/Toggle",
  component: Toggle<string>,
  args: { children: "Compact view" },
} satisfies Meta<typeof Toggle<string>>

export default meta
type Story = StoryObj<typeof meta>

export const Controlled: Story = {
  render: function ControlledExample(args) {
    const [pressed, setPressed] = useState(false)
    return (
      <Toggle
        {...args}
        variant="outline"
        pressed={pressed}
        onPressedChange={setPressed}
      />
    )
  },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", {
      name: "Compact view",
      pressed: false,
    })
    const off = getComputedStyle(toggle).backgroundColor
    await userEvent.tab()
    await expect(toggle).toHaveFocus()
    await expect(getComputedStyle(toggle).boxShadow).not.toBe("none")
    await userEvent.keyboard(" ")
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(
      canvas.getByRole("button", { name: "Compact view", pressed: true })
    ).toBe(toggle)
    await waitFor(() =>
      expect(getComputedStyle(toggle).backgroundColor).not.toBe(off)
    )
  },
}

const change = fn()

export const Disabled: Story = {
  args: { disabled: true, defaultPressed: true, onPressedChange: change },
  beforeEach: () => change.mockClear(),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { pressed: true })
    await expect(toggle).toBeDisabled()
    await userEvent.click(toggle)
    await expect(change).not.toHaveBeenCalled()
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Toggle key={size} size={size}>
          {size}
        </Toggle>
      ))}
      {(["icon-sm", "icon", "icon-lg"] as const).map((size) => (
        <Toggle key={size} size={size} aria-label={size}>
          <IconLayoutRows aria-hidden="true" />
        </Toggle>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const toggles = canvas.getAllByRole("button")
    await expect(
      toggles.map((toggle) => toggle.getBoundingClientRect().height)
    ).toEqual([32, 36, 40, 32, 36, 40])
    await expect(
      toggles.slice(3).map((toggle) => toggle.getBoundingClientRect().width)
    ).toEqual([32, 36, 40])
    await userEvent.click(toggles[3]!)
    await expect(toggles[3]).toHaveAttribute("aria-pressed", "true")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-28 bg-background p-2">
          <Toggle
            variant="outline"
            defaultPressed
            className="wrap-anywhere whitespace-normal"
          >
            แสดงรายละเอียดเพิ่มเติม
          </Toggle>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const toggles = canvas.getAllByRole("button", {
      name: "แสดงรายละเอียดเพิ่มเติม",
      pressed: true,
    })
    await expect(document.documentElement).toHaveClass("dark")
    await expect(
      toggles.map((toggle) => getComputedStyle(toggle).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const toggle of toggles) {
      await expect(toggle.scrollWidth).toBe(toggle.clientWidth)
    }
  },
}

export const Uncontrolled: Story = {
  args: { onPressedChange: change },
  beforeEach: () => change.mockClear(),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Compact view" })
    await expect(toggle).toHaveAttribute("type", "button")
    await expect(toggle).toHaveAttribute("data-slot", "toggle")
    await expect(toggle).toHaveAttribute("data-variant", "default")
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(change).toHaveBeenLastCalledWith(true, expect.anything())
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await expect(change).toHaveBeenLastCalledWith(false, expect.anything())
    await expect(change).toHaveBeenCalledTimes(2)
  },
}
