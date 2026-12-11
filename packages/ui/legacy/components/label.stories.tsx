import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent } from "storybook/test"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

const meta = {
  title: "Components/Label",
  component: Label,
  args: { children: "Workspace name" },
} satisfies Meta<typeof Label>

export default meta
type Story = StoryObj<typeof meta>

export const Associated: Story = {
  render: (args) => (
    <div className="grid max-w-xs gap-2">
      <Label {...args} htmlFor="workspace-name" />
      <Input id="workspace-name" />
    </div>
  ),
  play: async ({ canvas }) => {
    const label = canvas.getByText("Workspace name")
    const input = canvas.getByRole("textbox", { name: "Workspace name" })
    await userEvent.click(label)
    await expect(input).toHaveFocus()
    await expect(getComputedStyle(label).fontSize).toBe("14px")
  },
}

export const Wrapping: Story = {
  args: { children: "ชื่อพื้นที่ทำงาน", render: <label className="grid" /> },
  render: (args) => (
    <Label {...args}>
      <span>{args.children}</span>
      <Input />
    </Label>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "ชื่อพื้นที่ทำงาน" })
    const label = input.closest("label")!
    await userEvent.click(canvas.getByText("ชื่อพื้นที่ทำงาน"))
    await expect(input).toHaveFocus()
    await expect(getComputedStyle(label).display).toBe("grid")
  },
}

export const Disabled: Story = {
  render: (args) => (
    <div className="grid max-w-xs gap-2">
      <Label {...args} disabled htmlFor="disabled-workspace-name" />
      <Input id="disabled-workspace-name" disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    const label = canvas.getByText("Workspace name")
    const input = canvas.getByRole("textbox", { name: "Workspace name" })
    await userEvent.click(label)
    await expect(input).toBeDisabled()
    await expect(input).not.toHaveFocus()
    await expect(getComputedStyle(label).cursor).toBe("not-allowed")
  },
}

export const WrapsDisabledControl: Story = {
  args: { children: "Archived workspace" },
  render: (args) => (
    <div className="grid max-w-xs gap-3">
      <Label {...args} className="flex-col items-start">
        <span>{args.children}</span>
        <Input disabled />
      </Label>
      <Label {...args} disabled={false} htmlFor="active-workspace">
        Active workspace
      </Label>
      <Input id="active-workspace" />
    </div>
  ),
  play: async ({ canvas }) => {
    const wrapping = canvas.getByText("Archived workspace").closest("label")!
    const active = canvas.getByText("Active workspace")
    await expect(wrapping).toHaveAttribute("data-slot", "label")
    await expect(wrapping).toHaveClass("flex-col")
    await expect(wrapping).not.toHaveAttribute("data-disabled")
    await expect(active).not.toHaveAttribute("data-disabled")
    // A disabled control inside the label dims it without the disabled prop.
    await expect(getComputedStyle(wrapping).color).not.toBe(
      getComputedStyle(active).color
    )
    await expect(getComputedStyle(wrapping).cursor).not.toBe("not-allowed")
    await expect(
      canvas.getByRole("textbox", { name: "Archived workspace" })
    ).toBeDisabled()
  },
}

export const DimmedByControl: Story = {
  args: { children: "Send weekly digest" },
  render: (args) => (
    <div className="grid max-w-xs gap-3">
      <div className="flex items-center gap-2">
        <Checkbox id="digest-on" />
        <Label {...args} htmlFor="digest-on" />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="digest-off" disabled />
        <Label {...args} htmlFor="digest-off" />
      </div>
      <div className="group flex items-center gap-2" data-disabled="">
        <Label {...args} htmlFor="digest-group" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const [enabled, byPeer, byGroup] = canvas.getAllByText(
      "Send weekly digest"
    ) as [HTMLElement, HTMLElement, HTMLElement]
    const dimmed = getComputedStyle(byPeer).color
    await expect(dimmed).not.toBe(getComputedStyle(enabled).color)
    await expect(getComputedStyle(byGroup).color).toBe(dimmed)
  },
}

export const Themed: Story = {
  args: { children: "CustomerNotificationEmailAddress" },
  globals: { theme: "dark" },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="grid w-28 min-w-0 gap-2 bg-background p-2 text-foreground"
        >
          <Label {...args} htmlFor={theme} />
          <Input id={theme} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const labels = canvas.getAllByText("CustomerNotificationEmailAddress")
    for (const label of labels) {
      const style = getComputedStyle(label)
      await expect(label.scrollWidth).toBe(label.clientWidth)
      await expect(label.clientHeight).toBeGreaterThan(
        parseFloat(style.lineHeight)
      )
      await expect(style.fontWeight).toBe(
        style.getPropertyValue("--control-font-weight").trim()
      )
    }
  },
}
