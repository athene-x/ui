import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"
import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"

const meta = {
  title: "Components/Accordion",
  component: Accordion<string>,
} satisfies Meta<typeof Accordion<string>>

export default meta
type Story = StoryObj<typeof meta>

function Questions() {
  return (
    <>
      <AccordionItem value="theme">
        <AccordionTrigger headingLevel={2}>
          Where can I change the theme?
        </AccordionTrigger>
        <AccordionContent>
          Use the Theme dropdown in the header.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="mode">
        <AccordionTrigger headingLevel={2}>
          Where can I change dark mode?
        </AccordionTrigger>
        <AccordionContent>
          Use the Dark mode switch in the header.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="admin" disabled>
        <AccordionTrigger headingLevel={2}>
          Can I change the workspace default?
        </AccordionTrigger>
        <AccordionContent>Ask the workspace administrator.</AccordionContent>
      </AccordionItem>
    </>
  )
}

export const Single: Story = {
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas }) => {
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    const mode = canvas.getByRole("button", {
      name: "Where can I change dark mode?",
    })
    const disabled = canvas.getByRole("button", {
      name: "Can I change the workspace default?",
    })
    await expect(theme.closest("h2")).not.toBeNull()
    await expect(theme.getBoundingClientRect().height).toBe(36)
    await userEvent.tab()
    await expect(theme).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(theme).toHaveAttribute("aria-expanded", "true")
    await userEvent.tab()
    await expect(mode).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(theme).toHaveAttribute("aria-expanded", "false")
    const panel = await canvas.findByRole("region", {
      name: "Where can I change dark mode?",
    })
    await expect(mode).toHaveAttribute("aria-controls", panel.id)
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeGreaterThan(20)
    )
    await expect(disabled).toBeDisabled()
  },
}

export const Multiple: Story = {
  args: { multiple: true, defaultValue: ["theme"], variant: "plain" },
  render: (args) => (
    <Accordion {...args}>
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Where can I change the theme?" })
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Where can I change dark mode?" })
    )
    await expect(canvas.getAllByRole("region")).toHaveLength(2)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-36 bg-background p-2 text-foreground"
        >
          <Accordion defaultValue={["details"]}>
            <AccordionItem value="details">
              <AccordionTrigger>รายละเอียดธีม {theme}</AccordionTrigger>
              <AccordionContent>ข้อมูลการตั้งค่าพื้นที่ทำงาน</AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const regions = canvas.getAllByRole("region")
    await expect(
      regions.map(
        (region) =>
          getComputedStyle(region.closest("[data-slot=accordion]")!)
            .borderTopWidth
      )
    ).toEqual(["2px", "1px", "1px"])
    for (const region of regions) {
      await expect(region.scrollWidth).toBe(region.clientWidth)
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
  args: { onValueChange: fn() },
  render: function ControlledAccordion(args) {
    const [value, setValue] = useState<string[]>([])
    return (
      <div className="flex max-w-sm flex-col gap-3">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setValue(["theme", "mode", "admin"])}
          >
            Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={() => setValue([])}>
            Collapse all
          </Button>
        </div>
        <Accordion
          {...args}
          multiple
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            args.onValueChange?.([...next], details)
          }}
        >
          <Questions />
        </Accordion>
      </div>
    )
  },
  play: async ({ args, canvas }) => {
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    const chevron = theme.querySelector("svg")!
    await expect(canvas.queryAllByRole("region")).toHaveLength(0)
    await userEvent.click(canvas.getByRole("button", { name: "Expand all" }))
    // The disabled item opens too: `disabled` blocks interaction, not state.
    await expect(canvas.getAllByRole("region")).toHaveLength(3)
    await expect(theme).toHaveAttribute("aria-expanded", "true")
    await waitFor(() => expect(getComputedStyle(chevron).rotate).toBe("180deg"))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.click(theme)
    await expect(args.onValueChange).toHaveBeenCalledWith(
      ["mode", "admin"],
      expect.anything()
    )
    await waitFor(() => expect(canvas.getAllByRole("region")).toHaveLength(2))
    await userEvent.click(canvas.getByRole("button", { name: "Collapse all" }))
    await waitFor(() => expect(canvas.queryAllByRole("region")).toHaveLength(0))
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  },
}

export const Disabled: Story = {
  args: { disabled: true, defaultValue: ["theme"] },
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas }) => {
    const triggers = canvas.getAllByRole("button")
    await expect(triggers).toHaveLength(3)
    for (const trigger of triggers) {
      await expect(trigger).toBeDisabled()
      await expect(trigger).toHaveAttribute("data-disabled")
      await expect(getComputedStyle(trigger).cursor).toBe("not-allowed")
      await expect(getComputedStyle(trigger).color).toBe(
        getComputedStyle(trigger.querySelector("svg")!).color
      )
    }
    await expect(canvas.getAllByRole("region")).toHaveLength(1)
    await userEvent.click(triggers[1]!)
    await expect(triggers[1]).toHaveAttribute("aria-expanded", "false")
    await expect(canvas.getAllByRole("region")).toHaveLength(1)
  },
}

const longQuestion =
  "เมื่อผู้ใช้ส่งคำขอเปลี่ยนแปลงข้อมูลส่วนตัวหลังจากเอกสารได้รับการอนุมัติแล้ว ระบบจะดำเนินการอย่างไรและใครเป็นผู้รับผิดชอบ"
const longAnswer =
  "ระบบจะสร้างคำขอใหม่และส่งต่อให้ผู้ตรวจสอบตามลำดับที่กำหนดไว้ในนโยบายของพื้นที่ทำงาน ผู้ขอจะได้รับการแจ้งเตือนทุกครั้งที่สถานะเปลี่ยน อ่านเพิ่มเติมได้ที่ "

export const LongContent: Story = {
  render: () => (
    <div className="w-40">
      <Accordion defaultValue={["long"]}>
        <AccordionItem value="long">
          <AccordionTrigger>{longQuestion}</AccordionTrigger>
          <AccordionContent>
            {longAnswer}
            <a href="#policy">นโยบายการเปลี่ยนแปลงข้อมูล</a>
            {" และรหัสอ้างอิง "}
            REQ-2026-000000000000000000000001
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="empty">
          <AccordionTrigger>ไม่มีรายละเอียด</AccordionTrigger>
          <AccordionContent />
        </AccordionItem>
      </Accordion>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: longQuestion })
    const root = trigger.closest<HTMLElement>("[data-slot=accordion]")!
    await expect(trigger.getBoundingClientRect().height).toBeGreaterThan(36)
    await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
    await expect(root.getBoundingClientRect().width).toBe(160)
    const chevron = trigger.querySelector("svg")!
    await expect(chevron.getBoundingClientRect().width).toBe(16)
    await expect(chevron.getBoundingClientRect().right).toBeLessThanOrEqual(
      root.getBoundingClientRect().right
    )
    const region = canvas.getByRole("region", { name: longQuestion })
    await expect(region.scrollWidth).toBe(region.clientWidth)
    const link = canvas.getByRole("link", { name: "นโยบายการเปลี่ยนแปลงข้อมูล" })
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    await expect(
      getComputedStyle(region.firstElementChild!).paddingBottom
    ).toBe("12px")
    await userEvent.click(canvas.getByRole("button", { name: "ไม่มีรายละเอียด" }))
    const empty = await canvas.findByRole("region", { name: "ไม่มีรายละเอียด" })
    await waitFor(() => expect(empty.getBoundingClientRect().height).toBe(16))
  },
}

export const KeepMounted: Story = {
  args: { keepMounted: true },
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas, canvasElement }) => {
    const panels = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=accordion-content]"
    )
    await expect(panels).toHaveLength(3)
    for (const panel of panels) {
      await expect(panel).toHaveAttribute("hidden")
      await expect(panel).not.toBeVisible()
    }
    await expect(canvas.queryAllByRole("region")).toHaveLength(0)
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    await userEvent.click(theme)
    await expect(panels[0]).not.toHaveAttribute("hidden")
    await expect(theme).toHaveAttribute("aria-controls", panels[0]!.id)
    await userEvent.click(theme)
    await waitFor(() => expect(panels[0]).toHaveAttribute("hidden"))
  },
}

export const HiddenUntilFound: Story = {
  args: { hiddenUntilFound: true },
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas, canvasElement }) => {
    const panels = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=accordion-content]"
    )
    await expect(panels).toHaveLength(3)
    for (const panel of panels) {
      await expect(panel).toHaveAttribute("hidden", "until-found")
    }
    await userEvent.click(
      canvas.getByRole("button", { name: "Where can I change dark mode?" })
    )
    await expect(panels[1]).not.toHaveAttribute("hidden")
    await expect(
      canvas.getByRole("region", { name: "Where can I change dark mode?" })
    ).toHaveTextContent("Use the Dark mode switch in the header.")
  },
}

export const MisusedKeepMounted: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Accordion hiddenUntilFound className="max-w-sm">
      <AccordionItem value="terms">
        <AccordionTrigger>Terms</AccordionTrigger>
        <AccordionContent keepMounted={false}>
          The service is provided as is.
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("keepMounted={false}")
      )
    )
    await expect(
      canvasElement.querySelector("[data-slot=accordion-content]")
    ).toHaveAttribute("hidden", "until-found")
  },
}

export const InCard: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Billing</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion variant="plain" defaultValue={["invoices"]}>
          <AccordionItem value="invoices">
            <AccordionTrigger>
              Invoices
              <Badge className="ms-auto">3</Badge>
            </AccordionTrigger>
            <AccordionContent>
              Three invoices are waiting for approval.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="receipts">
            <AccordionTrigger headingLevel={4}>Receipts</AccordionTrigger>
            <AccordionContent>No receipts yet.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    const invoices = canvas.getByRole("button", { name: "Invoices 3" })
    const receipts = canvas.getByRole("button", { name: "Receipts" })
    await expect(invoices.closest("h3")).not.toBeNull()
    await expect(receipts.closest("h4")).not.toBeNull()
    const root = invoices.closest<HTMLElement>("[data-slot=accordion]")!
    await expect(getComputedStyle(root).borderTopWidth).toBe("0px")
    const items = root.querySelectorAll<HTMLElement>(
      "[data-slot=accordion-item]"
    )
    await expect(getComputedStyle(items[0]!).borderTopWidth).toBe("0px")
    await expect(getComputedStyle(items[1]!).borderTopWidth).toBe("1px")
    const badge = invoices.querySelector("[data-slot=badge]")!
    const chevron = invoices.querySelector("svg")!
    await expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(
      chevron.getBoundingClientRect().left
    )
    await expect(
      canvas.getByRole("region", { name: "Invoices 3" }).getBoundingClientRect()
        .width
    ).toBe(root.getBoundingClientRect().width)
  },
}
