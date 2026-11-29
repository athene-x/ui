import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import { Input } from "@athene-x/ui/components/input"

const meta = {
  title: "Components/Collapsible",
  component: Collapsible,
} satisfies Meta<typeof Collapsible>

export default meta
type Story = StoryObj<typeof meta>

export const Disclosure: Story = {
  args: { variant: "outline" },
  render: (args) => (
    <Collapsible {...args} className="w-52 max-w-full">
      <CollapsibleTrigger showIndicator>Contact details</CollapsibleTrigger>
      <CollapsibleContent>
        <Button variant="outline">Edit contact</Button>
      </CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Contact details" })
    await expect(trigger.getBoundingClientRect().height).toBe(36)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(
      canvas.queryByRole("button", { name: "Edit contact" })
    ).toBeNull()
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const button = await canvas.findByRole("button", { name: "Edit contact" })
    const panel = button.closest("[data-slot=collapsible-content]")!
    await expect(trigger).toHaveAttribute("aria-controls", panel.id)
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeGreaterThan(36)
    )
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await userEvent.click(trigger)
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Edit contact" })).toBeNull()
    )
  },
}

export const PersistentPanel: Story = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger render={<Button variant="outline" />}>
        Notes
      </CollapsibleTrigger>
      <CollapsibleContent keepMounted>
        <Input aria-label="Note title" />
      </CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Notes" })
    const input = canvas.getByRole("textbox", { name: "Note title" })
    await userEvent.type(input, "Handover")
    await userEvent.click(trigger)
    await waitFor(() => expect(input).not.toBeVisible())
    await userEvent.click(trigger)
    await expect(input).toHaveValue("Handover")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-28 bg-background p-2">
          <Collapsible variant="outline" defaultOpen disabled>
            <CollapsibleTrigger showIndicator>
              รายละเอียดเพิ่มเติม
            </CollapsibleTrigger>
            <CollapsibleContent>ข้อมูลลูกค้า</CollapsibleContent>
          </Collapsible>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const triggers = canvas.getAllByRole("button", { name: "รายละเอียดเพิ่มเติม" })
    await expect(
      triggers.map(
        (trigger) => getComputedStyle(trigger.parentElement!).borderTopWidth
      )
    ).toEqual(["2px", "1px", "1px"])
    for (const trigger of triggers) {
      await expect(trigger).toBeDisabled()
      await expect(trigger).toHaveAttribute("aria-expanded", "true")
      await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
    }
  },
}
