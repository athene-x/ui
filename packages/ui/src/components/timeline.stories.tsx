import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconCheck, IconMessage, IconPencil, IconX } from "@tabler/icons-react"
import type * as React from "react"
import { expect } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import { Direction } from "@athene-x/ui/components/direction"
import { Empty, EmptyTitle } from "@athene-x/ui/components/empty"
import { Item, ItemContent, ItemTitle } from "@athene-x/ui/components/item"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import {
  Timeline,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@athene-x/ui/components/timeline"
import { TraceLine } from "@athene-x/ui/components/trace"

import { inDark, referencePlay } from "../internal/story"

const meta = {
  title: "Components/Timeline",
  component: Timeline,
} satisfies Meta<typeof Timeline>

export default meta
type Story = StoryObj<typeof meta>

const box = (element: Element) => element.getBoundingClientRect()
const dataNames = (element: Element) =>
  element
    .getAttributeNames()
    .filter((name) => name.startsWith("data-"))
    // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
    .sort()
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

export const Variants: Story = {
  render: () => (
    <Timeline aria-label="Variants" className="w-80">
      {(
        [
          ["default", <IconPencil key="i" />, "Edited"],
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const colors = canvas
      .getAllByRole("listitem")
      .map((item) => getComputedStyle(slot(item, "timeline-indicator")).color)
    await expect(new Set(colors).size).toBe(5)
    const title = slot(canvas.getAllByRole("listitem")[0]!, "timeline-title")
    await expect(box(title).right).toBeCloseTo(
      box(canvas.getByRole("list")).right,
      0
    )
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const indicator = slot(
      canvas.getAllByRole("listitem")[0]!,
      "timeline-indicator"
    )
    const avatar = slot(indicator, "avatar")
    await expect(box(avatar).width).toBe(32)
    await expect(getComputedStyle(indicator).borderTopWidth).toBe("0px")
  }),
}

export const Small: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Approval size="sm" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole("listitem")
    await expect(box(slot(first!, "timeline-indicator")).width).toBe(24)
    await expect(box(second!).top - box(first!).top).toBe(24 + 16)
    await expect(
      box(slot(second!, "timeline-indicator").querySelector("svg")!).width
    ).toBe(14)
    await expect(
      getComputedStyle(slot(first!, "timeline-title")).fontSize
    ).toBe("14px")
  }),
}

export const Narrow: Story = {
  render: () => (
    <div className="w-64 border border-dashed p-2">
      <Approval />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    const item = canvas.getAllByRole("listitem")[1]!
    const title = slot(item, "timeline-title")
    const time = slot(item, "timeline-time")
    const description = slot(item, "timeline-description")
    await expect(box(time).left).toBe(box(title).left)
    await expect(box(time).top).toBeGreaterThanOrEqual(box(title).bottom)
    await expect(box(description).top).toBeGreaterThanOrEqual(box(time).bottom)
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const item = canvas.getByRole("listitem")
    const title = slot(item, "timeline-title")
    const quote = item.querySelector("blockquote")!
    await expect(box(quote).left).toBe(box(title).left)
    await expect(box(quote).right).toBeCloseTo(box(item).right, 0)
    await expect(box(canvas.getByText("To do")).left).toBe(box(title).left)
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const item = canvas.getAllByRole("listitem")[0]!
    const dot = slot(item, "timeline-indicator")
    await expect(box(dot).left).toBeGreaterThan(
      box(slot(item, "timeline-title")).left
    )
    await expect(box(slot(item, "timeline-time")).left).toBeLessThan(
      box(slot(item, "timeline-title")).left
    )
    // The line runs down the middle of the rail, on the right.
    const line = getComputedStyle(item, "::before")
    await expect(parseFloat(line.right)).toBeCloseTo(32 / 2 - 0.5, 1)
    await expect(parseFloat(line.left)).toBeGreaterThan(200)
  }),
}

export const EmptyState: Story = {
  render: () => (
    <div className="w-80">
      <Empty>
        <EmptyTitle>No activity yet</EmptyTitle>
      </Empty>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByText("No activity yet")).toBeVisible()
  }),
}

// What renders nothing, such as `{false && <Icon />}`, leaves the dot, as
// DescriptionListDetails treats it as empty. `0` is content.
export const NothingKeepsTheDot: Story = {
  render: () => (
    <Timeline aria-label="Nothing" className="w-80">
      {Object.entries({
        false: false,
        true: true,
        "empty string": "",
        "empty array": [],
        "array of nothing": [null, false],
        zero: 0,
      }).map(([name, content]) => (
        <TimelineItem key={name}>
          <TimelineIndicator data-testid={name}>{content}</TimelineIndicator>
          <TimelineTitle>{name}</TimelineTitle>
        </TimelineItem>
      ))}
    </Timeline>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bare = [
      "false",
      "true",
      "empty string",
      "empty array",
      "array of nothing",
    ]
    for (const name of bare) {
      const indicator = canvas.getByTestId(name)
      await expect(indicator.firstElementChild, name).toHaveClass("size-2.5")
      await expect(getComputedStyle(indicator).borderTopWidth, name).toBe("0px")
    }
    // The control: content has no dot, and sits in a bordered circle.
    const zero = canvas.getByTestId("zero")
    await expect(zero.firstElementChild).toBeNull()
    await expect(zero).toHaveTextContent("0")
    await expect(getComputedStyle(zero).borderTopWidth).toBe("1px")
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByRole("list")).toHaveAttribute("aria-busy", "true")
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3)
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Releases" })
    await expect(list.tagName).toBe("UL")
    await expect(list).toHaveAttribute("data-slot", "timeline")
    // The whole set of data attributes, so none for size; the width of the
    // indicator below shows that `size` arrived.
    await expect(dataNames(list)).toEqual(["data-slot"])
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
    await expect(dataNames(indicator)).toEqual(["data-slot"])
    await expect(indicator).toHaveClass("text-success")
    await expect(box(indicator).width).toBe(24)
    await expect(slot(list, "timeline-description").tagName).toBe("P")
  }),
}

export const HiddenIndicator: Story = {
  render: () => (
    <Timeline aria-label="Steps" className="w-80">
      <TimelineItem>
        <TimelineIndicator aria-hidden={false}>1</TimelineIndicator>
        <TimelineTitle>Read by screen readers</TimelineTitle>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator>2</TimelineIndicator>
        <TimelineTitle>Hidden by default</TimelineTitle>
      </TimelineItem>
    </Timeline>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [read, hidden] = canvas
      .getAllByRole("listitem")
      .map((item) => slot(item, "timeline-indicator"))
    await expect(read).toHaveAttribute("aria-hidden", "false")
    await expect(hidden).toHaveAttribute("aria-hidden", "true")
  }),
}

// Runs in every style: a nested timeline takes its sizes from itself, whichever
// of the two is small.
export const Nested: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-8">
      {(["default", "sm"] as const).map((outer) => {
        const inner = outer === "sm" ? "default" : "sm"
        return (
          <Timeline key={outer} size={outer} aria-label={`Outer ${outer}`}>
            <TimelineItem>
              <TimelineIndicator>
                <IconCheck />
              </TimelineIndicator>
              <TimelineTitle>Outer</TimelineTitle>
              <Timeline size={inner} aria-label={`Inner of ${outer}`}>
                <TimelineItem>
                  <TimelineIndicator>
                    <IconCheck />
                  </TimelineIndicator>
                  <TimelineTitle>Inner</TimelineTitle>
                </TimelineItem>
              </Timeline>
            </TimelineItem>
          </Timeline>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const sizes = (name: string) => {
      const indicator = slot(
        canvas.getByRole("list", { name }),
        "timeline-indicator"
      )
      return [box(indicator).width, box(indicator.querySelector("svg")!).width]
    }
    await expect(sizes("Outer default")).toEqual([32, 16])
    await expect(sizes("Inner of default")).toEqual([24, 14])
    await expect(sizes("Outer sm")).toEqual([24, 14])
    await expect(sizes("Inner of sm")).toEqual([32, 16])
  },
}

// Runs in every style: an avatar fills the indicator, whatever size the style
// gives the avatar, so a caller sizes it from the indicator under the same
// variant. Dark, as the Avatar stories are.
export const AvatarFillsIndicator: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-4">
      {(["default", "sm"] as const).map((size) => (
        <Timeline key={size} size={size} aria-label={size} className="w-80">
          {(["default", "sm", "lg"] as const).map((avatar) => (
            <TimelineItem key={avatar}>
              <TimelineIndicator>
                <Avatar size={avatar} decorative>
                  <AvatarFallback>PN</AvatarFallback>
                </Avatar>
              </TimelineIndicator>
              <TimelineTitle>Avatar {avatar}</TimelineTitle>
            </TimelineItem>
          ))}
        </Timeline>
      ))}
      <Timeline aria-label="own" className="w-80">
        <TimelineItem>
          <TimelineIndicator className="[&>[data-slot=avatar]]:size-5">
            <Avatar decorative>
              <AvatarFallback>PN</AvatarFallback>
            </Avatar>
          </TimelineIndicator>
          <TimelineTitle>Own avatar size</TimelineTitle>
        </TimelineItem>
      </Timeline>
    </div>
  ),
  play: async ({ canvas }) => {
    const own = canvas
      .getByRole("list", { name: "own" })
      .querySelector('[data-slot="avatar"]')!
    await expect(box(own).width).toBe(20)

    for (const [size, rail] of [
      ["default", 32],
      ["sm", 24],
    ] as const) {
      const list = canvas.getByRole("list", { name: size })
      for (const avatar of list.querySelectorAll('[data-slot="avatar"]')) {
        await expect([box(avatar).width, box(avatar).height]).toEqual([
          rail,
          rail,
        ])
        const indicator = getComputedStyle(avatar.parentElement!)
        await expect(indicator.borderTopWidth).toBe("0px")
        await expect(indicator.backgroundColor).toBe("rgba(0, 0, 0, 0)")
      }
    }
  },
}

// Runs in every style: a timeline inside an item leaves the item as it was.
export const InsideItem: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-4">
      {[true, false].map((withTimeline) => (
        <Item key={String(withTimeline)} variant="outline">
          <ItemContent>
            <ItemTitle>Purchase request PR-1042</ItemTitle>
            {withTimeline ? (
              <Timeline aria-label="Activity" size="sm">
                <TimelineItem>
                  <TimelineIndicator />
                  <TimelineTitle>Submitted</TimelineTitle>
                </TimelineItem>
              </Timeline>
            ) : (
              <p>No activity</p>
            )}
          </ItemContent>
        </Item>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [withTimeline, without] = [
      ...canvasElement.querySelectorAll('[data-slot="item"]'),
    ].map((item) => {
      const style = getComputedStyle(item)
      return [
        style.paddingTop,
        style.paddingRight,
        style.paddingBottom,
        style.paddingLeft,
        style.columnGap,
      ]
    })
    await expect(withTimeline).toEqual(without)
    await expect(without![0]).not.toBe("0px")
  },
}

const variants = [
  "default",
  "brand",
  "success",
  "warning",
  "destructive",
] as const

// The text in the indicators is what axe checks for contrast; icons are not
// text. `aria-hidden={false}` on the same content, so that axe reads it either
// way.
function Every({ size }: { size: "default" | "sm" }) {
  return (
    <Timeline size={size} aria-label={`Every ${size}`}>
      {variants.map((variant) => (
        <TimelineItem key={variant}>
          <TimelineIndicator variant={variant}>12</TimelineIndicator>
          <TimelineTitle>{variant} text</TimelineTitle>
          <TimelineTime dateTime="2026-11-30">30 Nov</TimelineTime>
          <TimelineDescription>Description</TimelineDescription>
        </TimelineItem>
      ))}
      {variants.map((variant) => (
        <TimelineItem key={variant}>
          <TimelineIndicator variant={variant} aria-hidden={false}>
            34
          </TimelineIndicator>
          <TimelineTitle>{variant} read text</TimelineTitle>
        </TimelineItem>
      ))}
      {variants.map((variant) => (
        <TimelineItem key={variant}>
          <TimelineIndicator variant={variant}>
            <IconCheck />
          </TimelineIndicator>
          <TimelineTitle>{variant} icon</TimelineTitle>
        </TimelineItem>
      ))}
      {variants.map((variant) => (
        <TimelineItem key={variant}>
          <TimelineIndicator variant={variant} />
          <TimelineTitle>{variant} dot</TimelineTitle>
        </TimelineItem>
      ))}
    </Timeline>
  )
}

export const Matrix: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-8">
      <Every size="default" />
      <Every size="sm" />
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// Runs in every style: the timeline's text is TraceLine's and its titles look
// like ItemTitle.
export const TimelineFollowsStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <Timeline aria-label="Activity">
        <TimelineItem>
          <TimelineTitle>Timeline title</TimelineTitle>
        </TimelineItem>
      </Timeline>
      <TraceLine>Trace line</TraceLine>
      <Item>
        <ItemTitle>Item title</ItemTitle>
      </Item>
    </div>
  ),
  play: async ({ canvas }) => {
    const list = getComputedStyle(canvas.getByRole("list"))
    const line = getComputedStyle(canvas.getByText("Trace line"))
    await expect(list.fontSize).toBe(line.fontSize)
    await expect(list.lineHeight).toBe(line.lineHeight)
    const ours = getComputedStyle(canvas.getByText("Timeline title"))
    const theirs = getComputedStyle(canvas.getByText("Item title"))
    await expect(ours.fontWeight).toBe(theirs.fontWeight)
    await expect(ours.textTransform).toBe(theirs.textTransform)
    await expect(ours.letterSpacing).toBe(theirs.letterSpacing)
  },
}

// Runs in every style: a caller's class wins over our rules and over the
// classes a part takes from the root. Each case has a sibling without the
// class, to show that there is something to win over.
export const TimelineClassNameWins: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-4">
      {(["default", "sm"] as const).map((size) => (
        <Timeline key={size} size={size} aria-label={size}>
          {["own", "default"].map((name) => (
            <TimelineItem
              key={name}
              data-testid={`${size}-${name}`}
              className={name === "own" ? "pb-1" : ""}
            >
              <TimelineIndicator
                className={
                  name === "own" ? "size-10 border-2 bg-transparent" : ""
                }
              >
                <IconCheck className={name === "own" ? "size-5" : ""} />
              </TimelineIndicator>
              <TimelineTitle
                className={name === "own" ? "col-span-1 font-light" : ""}
              >
                {size} {name}
              </TimelineTitle>
              <div
                data-testid={`${size}-${name}-extra`}
                className={name === "own" ? "col-span-1 col-start-1" : ""}
              >
                1
              </div>
            </TimelineItem>
          ))}
          <TimelineItem>
            <TimelineTitle>Last</TimelineTitle>
          </TimelineItem>
        </Timeline>
      ))}
      {["", "text-lg"].map((className) => (
        <Timeline
          key={className}
          className={className}
          aria-label={className || "plain"}
        >
          <TimelineItem>
            <TimelineTitle>Text</TimelineTitle>
          </TimelineItem>
        </Timeline>
      ))}
      {/* Narrow: the time's place there takes the same variant. */}
      <div className="w-64">
        <Timeline aria-label="narrow">
          {["@max-xs/timeline:col-start-3", ""].map((className) => (
            <TimelineItem key={className}>
              <TimelineTitle>Narrow</TimelineTitle>
              <TimelineTime className={className}>now</TimelineTime>
            </TimelineItem>
          ))}
        </Timeline>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [size, rail, gap, icon] of [
      ["default", 32, "24px", 16],
      ["sm", 24, "16px", 14],
    ] as const) {
      const parts = (name: string) => {
        const item = canvas.getByTestId(`${size}-${name}`)
        const indicator = slot(item, "timeline-indicator")
        return {
          item: getComputedStyle(item),
          indicator: getComputedStyle(indicator),
          width: box(indicator).width,
          svg: box(indicator.querySelector("svg")!).width,
          title: getComputedStyle(slot(item, "timeline-title")),
          extra: getComputedStyle(canvas.getByTestId(`${size}-${name}-extra`)),
        }
      }
      const base = parts("default")
      const own = parts("own")
      await expect([base.width, own.width]).toEqual([rail, 40])
      await expect([base.svg, own.svg]).toEqual([icon, 20])
      await expect(base.item.paddingBottom).toBe(gap)
      await expect(own.item.paddingBottom).toBe("4px")
      await expect(base.indicator.borderTopWidth).toBe("1px")
      await expect(own.indicator.borderTopWidth).toBe("2px")
      await expect(base.indicator.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
      await expect(own.indicator.backgroundColor).toBe("rgba(0, 0, 0, 0)")
      await expect(base.title.gridColumnEnd).toBe("span 2")
      await expect(own.title.gridColumnEnd).toBe("span 1")
      await expect(own.title.fontWeight).toBe("300")
      await expect(base.title.fontWeight).not.toBe("300")
      await expect(base.extra.gridColumnStart).toBe("2")
      await expect(base.extra.gridColumnEnd).toBe("span 2")
      await expect(own.extra.gridColumnStart).toBe("1")
      await expect(own.extra.gridColumnEnd).toBe("span 1")
      const list = canvas.getByRole("list", { name: size })
      await expect(getComputedStyle(list.lastElementChild!).paddingBottom).toBe(
        "0px"
      )
    }

    const text = (name: string) =>
      getComputedStyle(canvas.getByRole("list", { name })).fontSize
    await expect(text("text-lg")).toBe("18px")
    await expect(text("plain")).not.toBe("18px")

    const [moved, unmoved] = canvas
      .getByRole("list", { name: "narrow" })
      .querySelectorAll("time")
    await expect(getComputedStyle(unmoved!).gridColumnStart).toBe("2")
    await expect(getComputedStyle(moved!).gridColumnStart).toBe("3")
  },
}
