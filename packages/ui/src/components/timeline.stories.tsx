import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconCheck, IconMessage, IconPencil, IconX } from "@tabler/icons-react"
import type * as React from "react"
import { expect } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import { Direction } from "@athene-x/ui/components/direction"
import { Empty, EmptyTitle } from "@athene-x/ui/components/empty"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import {
  Timeline,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@athene-x/ui/components/timeline"

const meta = {
  title: "Components/Timeline",
  component: Timeline,
} satisfies Meta<typeof Timeline>

export default meta
type Story = StoryObj<typeof meta>

const box = (element: Element) => element.getBoundingClientRect()
const slot = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)!

function Approval(props: React.ComponentProps<typeof Timeline>) {
  return (
    <Timeline aria-label="Activity" {...props}>
      <TimelineItem>
        <TimelineIndicator />
        <TimelineTitle>Preeya submitted the request</TimelineTitle>
        <TimelineTime dateTime="2026-11-12T09:14">12 Nov, 09:14</TimelineTime>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="brand">
          <IconMessage />
        </TimelineIndicator>
        <TimelineTitle>Somchai commented</TimelineTitle>
        <TimelineTime dateTime="2026-11-13T15:02">13 Nov, 15:02</TimelineTime>
        <TimelineDescription>
          Please attach the supplier quote before finance reviews it.
        </TimelineDescription>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="success">
          <IconCheck />
        </TimelineIndicator>
        <TimelineTitle>Wanida approved</TimelineTitle>
        <TimelineTime dateTime="2026-11-14T10:30">14 Nov, 10:30</TimelineTime>
      </TimelineItem>
    </Timeline>
  )
}

export const Default: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Approval />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Activity" })
    const items = canvas.getAllByRole("listitem")
    await expect(items).toHaveLength(3)
    const [first, second, last] = items
    const dot = slot(first!, "timeline-indicator")
    await expect(dot).toHaveAttribute("aria-hidden", "true")
    await expect(box(dot).width).toBe(32)
    await expect(box(dot.firstElementChild!).width).toBe(10)
    const time = slot(first!, "timeline-time")
    await expect(time.tagName).toBe("TIME")
    await expect(time).toHaveAttribute("dateTime", "2026-11-12T09:14")
    await expect(box(time).right).toBeCloseTo(box(list).right, 0)
    await expect(box(time).top).toBe(box(slot(first!, "timeline-title")).top)
    await expect(getComputedStyle(time).fontSize).toBe("12px")

    const line = getComputedStyle(first!, "::before")
    await expect(line.width).toBe("1px")
    await expect(line.position).toBe("absolute")
    await expect(getComputedStyle(last!, "::before").display).toBe("none")
    await expect(box(second!).top - box(first!).top).toBe(32 + 24)

    const description = slot(second!, "timeline-description")
    const title = slot(second!, "timeline-title")
    await expect(box(description).left).toBe(box(title).left)
    await expect(box(description).top).toBeGreaterThanOrEqual(box(title).bottom)
    await expect(getComputedStyle(description).color).not.toBe(
      getComputedStyle(title).color
    )
    const icon = slot(second!, "timeline-indicator")
    await expect(box(icon.querySelector("svg")!).width).toBe(16)
    await expect(getComputedStyle(icon).borderTopWidth).toBe("1px")
  },
}

export const Variants: Story = {
  render: () => (
    <Timeline aria-label="Variants" className="w-80">
      {(
        [
          ["neutral", <IconPencil key="i" />, "Edited"],
          ["brand", <IconMessage key="i" />, "Commented"],
          ["success", <IconCheck key="i" />, "Approved"],
          ["warning", <IconPencil key="i" />, "Sent back for changes"],
          ["destructive", <IconX key="i" />, "Rejected"],
        ] as const
      ).map(([variant, icon, title]) => (
        <TimelineItem key={variant}>
          <TimelineIndicator variant={variant}>{icon}</TimelineIndicator>
          <TimelineTitle>{title}</TimelineTitle>
        </TimelineItem>
      ))}
    </Timeline>
  ),
  play: async ({ canvas }) => {
    const colors = canvas
      .getAllByRole("listitem")
      .map((item) => getComputedStyle(slot(item, "timeline-indicator")).color)
    await expect(new Set(colors).size).toBe(5)
    const title = slot(canvas.getAllByRole("listitem")[0]!, "timeline-title")
    await expect(box(title).right).toBeCloseTo(
      box(canvas.getByRole("list")).right,
      0
    )
  },
}

export const WithAvatars: Story = {
  globals: { theme: "dark" },
  render: () => (
    <Timeline aria-label="Comments" className="w-[32rem]">
      {[
        ["PN", "Preeya Naree", "Uploaded the contract", "2h ago"],
        ["SK", "Somchai Kittisak", "Asked for a signed copy", "1h ago"],
      ].map(([initials, name, text, time]) => (
        <TimelineItem key={initials}>
          <TimelineIndicator>
            <Avatar size="sm" decorative>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </TimelineIndicator>
          <TimelineTitle>{name}</TimelineTitle>
          <TimelineTime dateTime="2026-11-30T09:00">{time}</TimelineTime>
          <TimelineDescription>{text}</TimelineDescription>
        </TimelineItem>
      ))}
    </Timeline>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const indicator = slot(
      canvas.getAllByRole("listitem")[0]!,
      "timeline-indicator"
    )
    const avatar = slot(indicator, "avatar")
    await expect(box(avatar).width).toBe(32)
    await expect(getComputedStyle(indicator).borderTopWidth).toBe("0px")
  },
}

export const Small: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Approval size="sm" />
    </div>
  ),
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole("listitem")
    await expect(box(slot(first!, "timeline-indicator")).width).toBe(24)
    await expect(box(second!).top - box(first!).top).toBe(24 + 16)
    await expect(
      box(slot(second!, "timeline-indicator").querySelector("svg")!).width
    ).toBe(14)
    await expect(
      getComputedStyle(slot(first!, "timeline-title")).fontSize
    ).toBe("14px")
  },
}

export const Narrow: Story = {
  render: () => (
    <div className="w-64 border border-dashed p-2">
      <Approval />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    const item = canvas.getAllByRole("listitem")[1]!
    const title = slot(item, "timeline-title")
    const time = slot(item, "timeline-time")
    const description = slot(item, "timeline-description")
    await expect(box(time).left).toBe(box(title).left)
    await expect(box(time).top).toBeGreaterThanOrEqual(box(title).bottom)
    await expect(box(description).top).toBeGreaterThanOrEqual(box(time).bottom)
  },
}

export const LongContent: Story = {
  render: () => (
    <Timeline aria-label="ประวัติ" className="w-96">
      <TimelineItem>
        <TimelineIndicator variant="warning" />
        <TimelineTitle>
          วนิดา ทองดี ส่งคำขอกลับให้แก้ไขเอกสารแนบและใบเสนอราคาของผู้ขายรายใหม่
        </TimelineTitle>
        <TimelineTime dateTime="2026-11-30T16:45">30 พ.ย. 16:45</TimelineTime>
        <TimelineDescription>
          REF-0000000000000000000000000000000000000000001 ต้องตรงกับเลขที่ในใบแจ้งหนี้
        </TimelineDescription>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator />
        <TimelineTitle>ไม่มีเวลา</TimelineTitle>
      </TimelineItem>
    </Timeline>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list")
    await expect(list.scrollWidth).toBe(list.clientWidth)
    const [long, short] = canvas.getAllByRole("listitem")
    const title = slot(long!, "timeline-title")
    await expect(box(title).height).toBeGreaterThan(32)
    await expect(box(slot(long!, "timeline-time")).left).toBeGreaterThan(
      box(title).right
    )
    const noTime = slot(short!, "timeline-title")
    await expect(box(noTime).right).toBeCloseTo(box(list).right, 0)
    const dot = slot(long!, "timeline-indicator")
    await expect(box(dot).top).toBe(box(title).top)
  },
}

export const ExtraContent: Story = {
  render: () => (
    <Timeline aria-label="Activity" className="w-[32rem]">
      <TimelineItem>
        <TimelineIndicator variant="brand" />
        <TimelineTitle>Status changed</TimelineTitle>
        <TimelineTime dateTime="2026-11-30T11:00">11:00</TimelineTime>
        <div className="flex items-center gap-2">
          <Badge size="sm">To do</Badge>→
          <Badge size="sm" variant="brand">
            In progress
          </Badge>
        </div>
        <blockquote className="rounded-md border p-3">
          Starting on this now.
        </blockquote>
      </TimelineItem>
    </Timeline>
  ),
  play: async ({ canvas }) => {
    const item = canvas.getByRole("listitem")
    const title = slot(item, "timeline-title")
    const quote = item.querySelector("blockquote")!
    await expect(box(quote).left).toBe(box(title).left)
    await expect(box(quote).right).toBeCloseTo(box(item).right, 0)
    await expect(box(canvas.getByText("To do")).left).toBe(box(title).left)
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl" className="w-80">
      <Timeline aria-label="النشاط">
        <TimelineItem>
          <TimelineIndicator />
          <TimelineTitle>تم الإرسال</TimelineTitle>
          <TimelineTime dateTime="2026-11-30">اليوم</TimelineTime>
        </TimelineItem>
        <TimelineItem>
          <TimelineIndicator variant="success" />
          <TimelineTitle>تمت الموافقة</TimelineTitle>
        </TimelineItem>
      </Timeline>
    </Direction>
  ),
  play: async ({ canvas }) => {
    const item = canvas.getAllByRole("listitem")[0]!
    const dot = slot(item, "timeline-indicator")
    await expect(box(dot).left).toBeGreaterThan(
      box(slot(item, "timeline-title")).left
    )
    await expect(box(slot(item, "timeline-time")).left).toBeLessThan(
      box(slot(item, "timeline-title")).left
    )
  },
}

export const EmptyState: Story = {
  render: () => (
    <div className="w-80">
      <Empty>
        <EmptyTitle>No activity yet</EmptyTitle>
      </Empty>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No activity yet")).toBeVisible()
  },
}

export const Loading: Story = {
  render: () => (
    <Timeline aria-label="Activity" aria-busy className="w-80">
      {[0, 1, 2].map((index) => (
        <TimelineItem key={index}>
          <TimelineIndicator />
          <TimelineTitle>
            <Skeleton className="h-4 w-40" />
          </TimelineTitle>
        </TimelineItem>
      ))}
    </Timeline>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("list")).toHaveAttribute("aria-busy", "true")
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-[28rem] bg-background p-3 text-foreground"
        >
          <Approval />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const lists = canvas.getAllByRole("list")
    const borders = lists.map(
      (list) =>
        getComputedStyle(slot(list.children[1]!, "timeline-indicator"))
          .borderTopWidth
    )
    await expect(borders).toEqual(["2px", "1px", "1px"])
    const weight = getComputedStyle(
      slot(lists[0]!.children[0]!, "timeline-title")
    ).fontWeight
    await expect(weight).toBe("700")
  },
}

export const CustomElements: Story = {
  render: () => (
    <Timeline size="sm" render={<ul aria-label="Releases" className="w-80" />}>
      <TimelineItem id="release-2">
        <TimelineIndicator variant="success" className="text-success">
          <IconCheck />
        </TimelineIndicator>
        <TimelineTitle render={<h3 className="text-base">Version 2.0</h3>} />
        <TimelineDescription render={<p />}>
          Adds the new approval flow.
        </TimelineDescription>
      </TimelineItem>
    </Timeline>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Releases" })
    await expect(list.tagName).toBe("UL")
    await expect(list).toHaveAttribute("data-slot", "timeline")
    await expect(list).toHaveAttribute("data-size", "sm")
    await expect(box(list).width).toBe(320)
    await expect(canvas.getByRole("listitem")).toHaveAttribute(
      "id",
      "release-2"
    )
    const title = canvas.getByRole("heading", { level: 3, name: "Version 2.0" })
    await expect(title).toHaveAttribute("data-slot", "timeline-title")
    await expect(getComputedStyle(title).fontSize).toBe("16px")
    const indicator = slot(list, "timeline-indicator")
    await expect(indicator).toHaveAttribute("aria-hidden", "true")
    await expect(indicator).toHaveAttribute("data-variant", "success")
    await expect(indicator).toHaveClass("text-success")
    await expect(box(indicator).width).toBe(24)
    await expect(slot(list, "timeline-description").tagName).toBe("P")
  },
}
