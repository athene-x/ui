import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconArrowUp } from "@tabler/icons-react"
import { expect } from "storybook/test"

import { Kbd, KbdGroup } from "@athene-x/ui/components/kbd"

const meta = {
  title: "Components/Kbd",
  component: Kbd,
  args: { children: "Esc" },
} satisfies Meta<typeof Kbd>

export default meta
type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-2">
      <Kbd {...args} />
      <Kbd size="sm">Enter</Kbd>
    </div>
  ),
  play: async ({ canvas }) => {
    const key = canvas.getByText("Esc")
    await expect(key.tagName).toBe("KBD")
    await expect(key).not.toHaveAttribute("tabindex")
    await expect(key.getBoundingClientRect().height).toBe(24)
    await expect(canvas.getByText("Enter").getBoundingClientRect().height).toBe(
      20
    )
  },
}

export const Shortcut: Story = {
  render: () => (
    <p className="w-24">
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>
          <IconArrowUp aria-hidden="true" />
          <span className="sr-only">Up Arrow</span>
        </Kbd>
        <Kbd>Enter</Kbd>
      </KbdGroup>
    </p>
  ),
  play: async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    const ctrl = canvas.getByText("Ctrl")
    const arrow = canvas.getByText("Up Arrow")
    const enter = canvas.getByText("Enter")
    await expect(group.tagName).toBe("KBD")
    await expect(group).toContainElement(arrow.closest("kbd")!)
    await expect(enter.getBoundingClientRect().top).toBeGreaterThan(
      ctrl.getBoundingClientRect().top
    )
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  args: { children: "Page Down", render: <kbd className="rounded-lg" /> },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <Kbd {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const keys = canvas.getAllByText("Page Down")
    await expect(
      keys.map((key) => getComputedStyle(key).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(
      new Set(keys.map((key) => getComputedStyle(key).backgroundColor)).size
    ).toBe(3)
    await expect(keys[0]).toHaveClass("rounded-lg")
  },
}
