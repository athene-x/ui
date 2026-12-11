import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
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

export const Controlled: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn")
    const error = spyOn(console, "error")
    return () => {
      warn.mockRestore()
      error.mockRestore()
    }
  },
  args: { onOpenChange: fn() },
  render: function ControlledCollapsible(args) {
    const [open, setOpen] = useState(false)
    return (
      <div className="flex w-64 flex-col gap-3">
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide filters" : "Show filters"}
        </Button>
        <Collapsible
          {...args}
          variant="outline"
          open={open}
          onOpenChange={(next, details) => {
            setOpen(next)
            args.onOpenChange?.(next, details)
          }}
        >
          <CollapsibleTrigger showIndicator>Filters</CollapsibleTrigger>
          <CollapsibleContent>Status, owner and due date.</CollapsibleContent>
        </Collapsible>
      </div>
    )
  },
  play: async ({ args, canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Filters" })
    const chevron = trigger.querySelector("svg")!
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(getComputedStyle(chevron).rotate).toBe("none")
    await userEvent.click(canvas.getByRole("button", { name: "Show filters" }))
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await waitFor(() => expect(getComputedStyle(chevron).rotate).toBe("180deg"))
    const panel = trigger.nextElementSibling as HTMLElement
    await expect(panel).toHaveAttribute("data-slot", "collapsible-content")
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeGreaterThan(30)
    )
    await expect(getComputedStyle(panel).transitionProperty).toBe("height")
    await userEvent.click(trigger)
    await expect(args.onOpenChange).toHaveBeenCalledWith(
      false,
      expect.anything()
    )
    await expect(
      canvas.getByRole("button", { name: "Show filters" })
    ).toBeVisible()
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  },
}

export const InCard: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Shipping address</CardTitle>
      </CardHeader>
      <CardContent>
        <p>123 Example Road, Bangkok 10110</p>
        <Collapsible className="mt-2">
          <CollapsibleTrigger showIndicator>
            Delivery instructions
          </CollapsibleTrigger>
          <CollapsibleContent>
            Leave the parcel with the building reception.
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", {
      name: "Delivery instructions",
    })
    const root = trigger.closest<HTMLElement>("[data-slot=collapsible]")!
    await expect(getComputedStyle(root).borderTopWidth).toBe("0px")
    await expect(getComputedStyle(trigger).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await userEvent.click(trigger)
    const panel = trigger.nextElementSibling as HTMLElement
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeGreaterThan(30)
    )
    await expect(panel.getBoundingClientRect().width).toBe(
      root.getBoundingClientRect().width
    )
    const inner = panel.firstElementChild as HTMLElement
    await expect(getComputedStyle(inner).paddingLeft).toBe(
      getComputedStyle(trigger).paddingLeft
    )
  },
}

const longLabel =
  "เงื่อนไขการคืนสินค้าและการขอเงินคืนสำหรับคำสั่งซื้อที่ชำระผ่านบัตรเครดิตและการโอนเงิน"
const longBody =
  "สินค้าต้องอยู่ในสภาพสมบูรณ์พร้อมบรรจุภัณฑ์เดิม ส่งคืนภายในสิบสี่วันนับจากวันที่ได้รับ เงินคืนจะเข้าบัญชีภายในเจ็ดวันทำการ รหัสอ้างอิง RMA-00000000000000000000000000001"

export const LongContent: Story = {
  render: () => (
    <div className="w-40">
      <Collapsible variant="outline" defaultOpen>
        <CollapsibleTrigger showIndicator>{longLabel}</CollapsibleTrigger>
        <CollapsibleContent>{longBody}</CollapsibleContent>
      </Collapsible>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: longLabel })
    const root = trigger.closest<HTMLElement>("[data-slot=collapsible]")!
    const chevron = trigger.querySelector("svg")!
    await expect(root.getBoundingClientRect().width).toBe(160)
    await expect(trigger.getBoundingClientRect().height).toBeGreaterThan(36)
    await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
    await expect(chevron.getBoundingClientRect().width).toBe(16)
    await expect(chevron.getBoundingClientRect().right).toBeLessThanOrEqual(
      root.getBoundingClientRect().right
    )
    const panel = trigger.nextElementSibling as HTMLElement
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(panel.getBoundingClientRect().height).toBeGreaterThan(60)
    await expect(panel).toHaveTextContent(longBody)
  },
}

export const HiddenUntilFound: Story = {
  render: () => (
    <Collapsible className="w-64">
      <CollapsibleTrigger showIndicator>Changelog</CollapsibleTrigger>
      <CollapsibleContent hiddenUntilFound>
        Version 2.1 adds dark mode.
      </CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Changelog" })
    const panel = trigger.nextElementSibling as HTMLElement
    await expect(panel).toHaveAttribute("hidden", "until-found")
    await expect(panel).not.toBeVisible()
    await expect(trigger).not.toHaveAttribute("aria-controls")
    await userEvent.click(trigger)
    await expect(panel).not.toHaveAttribute("hidden")
    await expect(trigger).toHaveAttribute("aria-controls", panel.id)
    await waitFor(() => expect(panel).toBeVisible())
    await userEvent.click(trigger)
    await waitFor(() => expect(panel).toHaveAttribute("hidden", "until-found"))
    await expect(panel).toBeInTheDocument()
  },
}

export const MisusedKeepMounted: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Collapsible className="w-64">
      <CollapsibleTrigger showIndicator>Terms</CollapsibleTrigger>
      <CollapsibleContent hiddenUntilFound keepMounted={false}>
        The service is provided as is.
      </CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("keepMounted={false}")
      )
    )
    await expect(
      canvasElement.querySelector("[data-slot=collapsible-content]")
    ).toHaveAttribute("hidden", "until-found")
  },
}

export const DisabledClosed: Story = {
  args: { disabled: true, variant: "outline" },
  render: (args) => (
    <Collapsible {...args} className="w-64">
      <CollapsibleTrigger showIndicator>Archived items</CollapsibleTrigger>
      <CollapsibleContent>Nothing has been archived.</CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Archived items" })
    await expect(trigger).toBeDisabled()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(getComputedStyle(trigger).cursor).toBe("not-allowed")
    await expect(getComputedStyle(trigger).color).toBe(
      getComputedStyle(trigger.querySelector("svg")!).color
    )
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(canvas.queryByText("Nothing has been archived.")).toBeNull()
    await userEvent.tab()
    await expect(trigger).not.toHaveFocus()
  },
}

export const Nested: Story = {
  render: () => (
    <Collapsible variant="outline" className="w-64">
      <CollapsibleTrigger showIndicator>Advanced</CollapsibleTrigger>
      <CollapsibleContent>
        <p>Rarely needed settings.</p>
        <Collapsible>
          <CollapsibleTrigger showIndicator>Developer</CollapsibleTrigger>
          <CollapsibleContent>Enable verbose logging.</CollapsibleContent>
        </Collapsible>
      </CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvas }) => {
    const outer = canvas.getByRole("button", { name: "Advanced" })
    await userEvent.click(outer)
    const inner = await canvas.findByRole("button", { name: "Developer" })
    const outerPanel = outer.nextElementSibling as HTMLElement
    await waitFor(() =>
      expect(outerPanel.getBoundingClientRect().height).toBeGreaterThan(60)
    )
    const closedHeight = outerPanel.getBoundingClientRect().height
    await expect(inner.getBoundingClientRect().height).toBe(36)
    await userEvent.click(inner)
    await expect(inner).toHaveAttribute("aria-expanded", "true")
    const innerPanel = inner.nextElementSibling as HTMLElement
    // The outer panel must grow with the inner one instead of clipping it.
    await waitFor(() =>
      expect(outerPanel.getBoundingClientRect().height).toBeGreaterThan(
        closedHeight + 30
      )
    )
    await expect(innerPanel.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      outerPanel.getBoundingClientRect().bottom
    )
    await expect(outer).toHaveAttribute("aria-expanded", "true")
    await userEvent.click(outer)
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Developer" })).toBeNull()
    )
  },
}
