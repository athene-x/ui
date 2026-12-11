import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconAlertTriangle, IconUsers } from "@tabler/icons-react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"

const meta = {
  title: "Components/Empty",
  component: Empty,
} satisfies Meta<typeof Empty>

export default meta
type Story = StoryObj<typeof meta>

const addCustomer = fn()

export const WithAction: Story = {
  beforeEach: () => addCustomer.mockClear(),
  render: (args) => (
    <Empty {...args}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconUsers />
        </EmptyMedia>
        <EmptyTitle render={<h2>No customers yet</h2>} />
        <EmptyDescription>Add a customer to get started.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={addCustomer}>Add customer</Button>
      </EmptyContent>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole("heading", { name: "No customers yet" })
    const action = canvas.getByRole("button", { name: "Add customer" })
    const media = canvasElement.querySelector("[data-slot=empty-media]")!
    await expect(media).toHaveAttribute("aria-hidden", "true")
    await expect(media).toHaveAttribute("data-variant", "icon")
    await expect(media.getBoundingClientRect().width).toBe(40)
    await expect(
      getComputedStyle(heading.closest("[data-slot=empty]")!).paddingLeft
    ).toBe("24px")
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(addCustomer).toHaveBeenCalledOnce()
  },
}

export const Compact: Story = {
  args: { size: "sm" },
  render: (args) => (
    <Empty {...args}>
      <EmptyTitle>No matches</EmptyTitle>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const title = canvas.getByText("No matches")
    await expect(getComputedStyle(title).fontSize).toBe("16px")
    await expect(getComputedStyle(title.parentElement!).paddingLeft).toBe(
      "16px"
    )
    await expect(title.parentElement).toHaveAttribute("data-size", "sm")
    await expect(title.parentElement).toHaveAttribute("data-variant", "plain")
    await expect(
      canvasElement.querySelectorAll("[data-slot^=empty-]")
    ).toHaveLength(1)
  },
}

export const Themed: Story = {
  args: { variant: "outline", size: "sm" },
  globals: { theme: "dark" },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-36 bg-background p-2 text-foreground"
        >
          <Empty {...args}>
            <EmptyTitle>ไม่พบข้อมูลลูกค้าในตัวกรองที่เลือก</EmptyTitle>
            <EmptyDescription>ลองค้นหาอีกครั้ง</EmptyDescription>
          </Empty>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const panels = [...canvasElement.querySelectorAll("[data-slot=empty]")]
    await expect(
      panels.map((panel) => getComputedStyle(panel).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const panel of panels) {
      await expect(panel.scrollWidth).toBe(panel.clientWidth)
      await expect(getComputedStyle(panel).borderTopStyle).toBe("dashed")
    }
  },
}

export const Outline: Story = {
  args: { variant: "outline" },
  render: (args) => (
    <Empty {...args} className="w-80">
      <EmptyHeader>
        <EmptyTitle>No files</EmptyTitle>
        <EmptyDescription>Drop files here to upload them.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const panel = canvasElement.querySelector<HTMLElement>("[data-slot=empty]")!
    const style = getComputedStyle(panel)
    await expect(style.borderTopWidth).toBe("1px")
    await expect(style.borderTopStyle).toBe("dashed")
    await expect(style.padding).toBe("24px")
    await expect(style.textAlign).toBe("center")
    const title = canvas.getByText("No files").getBoundingClientRect()
    const box = panel.getBoundingClientRect()
    await expect(
      Math.abs(title.left + title.width / 2 - (box.left + box.width / 2))
    ).toBeLessThanOrEqual(1)
    await expect(
      getComputedStyle(canvas.getByText(/Drop files/)).color
    ).not.toBe(getComputedStyle(canvas.getByText("No files")).color)
  },
}

export const WithLink: Story = {
  render: () => (
    <Empty className="w-80">
      <EmptyHeader>
        <EmptyTitle>ยังไม่มีรายงาน</EmptyTitle>
        <EmptyDescription>
          รายงานจะปรากฏที่นี่เมื่อสร้างเสร็จ <a href="#docs">อ่านวิธีสร้างรายงาน</a>
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvasElement.querySelector("[data-slot=empty-media]")
    ).toBeNull()
    const link = canvas.getByRole("link", { name: "อ่านวิธีสร้างรายงาน" })
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    await userEvent.tab()
    await expect(link).toHaveFocus()
  },
}

export const WithImage: Story = {
  render: () => (
    <Empty className="w-64">
      <EmptyHeader>
        <EmptyMedia>
          <img
            alt=""
            width={320}
            height={120}
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='120'%3E%3Crect width='320' height='120' fill='%23cbd5e1'/%3E%3C/svg%3E"
            className="h-auto max-w-full rounded-md"
          />
        </EmptyMedia>
        <EmptyTitle>No photos</EmptyTitle>
        <EmptyDescription>Photos you upload show up here.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const media = canvasElement.querySelector<HTMLElement>(
      "[data-slot=empty-media]"
    )!
    const panel = canvasElement.querySelector<HTMLElement>("[data-slot=empty]")!
    await expect(media).toHaveAttribute("aria-hidden", "true")
    await expect(canvas.queryByRole("img")).toBeNull()
    // The default media has no fixed box: the image sets the size and shrinks
    // to the panel instead of overflowing it.
    await expect(media.getBoundingClientRect().width).toBeLessThanOrEqual(
      panel.clientWidth - 48
    )
    await expect(media.getBoundingClientRect().width).toBeGreaterThan(40)
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(
      canvas.getByText("No photos").getBoundingClientRect().top -
        media.getBoundingClientRect().bottom
    ).toBe(12)
  },
}

export const MultipleActions: Story = {
  render: () => (
    <Empty variant="outline" size="sm" className="w-56">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconUsers />
        </EmptyMedia>
        <EmptyTitle>ยังไม่มีสมาชิกในทีม</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">เชิญสมาชิกใหม่</Button>
        <Button size="sm" variant="outline">
          นำเข้าจากไฟล์ CSV
        </Button>
      </EmptyContent>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const invite = canvas.getByRole("button", { name: "เชิญสมาชิกใหม่" })
    const importCsv = canvas.getByRole("button", { name: "นำเข้าจากไฟล์ CSV" })
    const panel = canvasElement.querySelector<HTMLElement>("[data-slot=empty]")!
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(importCsv.getBoundingClientRect().top).toBeGreaterThan(
      invite.getBoundingClientRect().bottom
    )
    const box = panel.getBoundingClientRect()
    for (const action of [invite, importCsv]) {
      const rect = action.getBoundingClientRect()
      await expect(
        Math.abs(rect.left + rect.width / 2 - (box.left + box.width / 2))
      ).toBeLessThanOrEqual(1)
    }
    await userEvent.tab()
    await expect(invite).toHaveFocus()
    await userEvent.tab()
    await expect(importCsv).toHaveFocus()
  },
}

export const InsideCard: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Recent orders</CardTitle>
      </CardHeader>
      <CardContent>
        <Empty size="sm">
          <EmptyHeader>
            <EmptyTitle>No orders this week</EmptyTitle>
            <EmptyDescription>
              Orders appear here as soon as customers check out.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]")!
    const panel = canvasElement.querySelector<HTMLElement>("[data-slot=empty]")!
    // The plain variant adds no second frame inside the card.
    await expect(getComputedStyle(panel).borderTopWidth).toBe("0px")
    await expect(getComputedStyle(panel).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(card).borderTopWidth).not.toBe("0px")
    const content = canvasElement.querySelector<HTMLElement>(
      "[data-slot=card-content]"
    )!
    await expect(panel.getBoundingClientRect().width).toBe(
      content.clientWidth -
        parseFloat(getComputedStyle(content).paddingLeft) -
        parseFloat(getComputedStyle(content).paddingRight)
    )
    await expect(
      getComputedStyle(canvas.getByText("No orders this week")).fontSize
    ).toBe(getComputedStyle(canvas.getByText("Recent orders")).fontSize)
  },
}

export const LongContent: Story = {
  render: () => (
    <Empty variant="outline" className="w-40">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconUsers />
        </EmptyMedia>
        <EmptyTitle>CustomerSegmentWithoutAnyBreakOpportunity</EmptyTitle>
        <EmptyDescription>
          ไม่พบลูกค้าที่ตรงกับเงื่อนไขการค้นหาและตัวกรองที่เลือกไว้ในขณะนี้
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">ล้างตัวกรองทั้งหมด</Button>
      </EmptyContent>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const panel = canvasElement.querySelector<HTMLElement>("[data-slot=empty]")!
    const title = canvas.getByText(/CustomerSegment/)
    await expect(panel.getBoundingClientRect().width).toBe(160)
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(title.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(title).lineHeight) * 2
    )
    await expect(
      canvasElement
        .querySelector("[data-slot=empty-media]")!
        .getBoundingClientRect().width
    ).toBe(40)
    await expect(
      canvas.getByRole("button").getBoundingClientRect().right
    ).toBeLessThanOrEqual(panel.getBoundingClientRect().right)
  },
}

export const LoadError: Story = {
  beforeEach: () => addCustomer.mockClear(),
  render: () => (
    <Empty variant="outline" className="w-80">
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="bg-destructive/10 text-destructive"
        >
          <IconAlertTriangle />
        </EmptyMedia>
        <EmptyTitle>Couldn't load customers</EmptyTitle>
        <EmptyDescription>
          Check your connection and try again.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={addCustomer}>
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const media = canvasElement.querySelector<HTMLElement>(
      "[data-slot=empty-media]"
    )!
    const neutral = getComputedStyle(canvas.getByText(/Couldn't load/)).color
    await expect(getComputedStyle(media).color).not.toBe(neutral)
    await expect(media.getBoundingClientRect().width).toBe(40)
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }))
    await expect(addCustomer).toHaveBeenCalledOnce()
  },
}

export const RenderProp: Story = {
  render: () => (
    <Empty
      render={<section aria-labelledby="empty-title" className="mt-2" />}
      className="w-80"
    >
      <EmptyHeader render={<hgroup />}>
        <EmptyTitle
          render={
            <h2 id="empty-title" className="uppercase">
              Nothing here
            </h2>
          }
        />
        <EmptyDescription render={<p />}>
          Items you star appear here.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent render={<nav aria-label="Suggestions" />}>
        <a href="#browse">Browse items</a>
      </EmptyContent>
    </Empty>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Nothing here" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "empty")
    await expect(getComputedStyle(region).marginTop).toBe("8px")
    await expect(getComputedStyle(region).textAlign).toBe("center")
    await expect(region.querySelector("hgroup")).toHaveAttribute(
      "data-slot",
      "empty-header"
    )
    const title = canvas.getByRole("heading", { level: 2 })
    await expect(getComputedStyle(title).textTransform).toBe("uppercase")
    await expect(getComputedStyle(title).fontWeight).toBe("600")
    await expect(canvas.getByText(/Items you star/).tagName).toBe("P")
    await expect(
      canvas.getByRole("navigation", { name: "Suggestions" })
    ).toHaveAttribute("data-slot", "empty-content")
  },
}
