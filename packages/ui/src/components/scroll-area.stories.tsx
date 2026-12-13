import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useRef, useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import { ScrollArea, ScrollBar } from "@athene-x/ui/components/scroll-area"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/ScrollArea",
  component: ScrollArea,
} satisfies Meta<typeof ScrollArea>

export default meta
type Story = StoryObj<typeof meta>

const tracksIn = (root: ParentNode) => [
  ...root.querySelectorAll<HTMLElement>("[data-slot=scroll-area-scrollbar]"),
]

const thumbOf = (viewport: HTMLElement) =>
  viewport.parentElement!.querySelector<HTMLElement>(
    "[data-slot=scroll-area-thumb]"
  )!

// The corner is the only child of the root without a data-slot.
const cornerOf = (viewport: HTMLElement) =>
  viewport.parentElement!.querySelector(":scope > div:not([data-slot])")

const contentIn = (viewport: HTMLElement) =>
  viewport.querySelector("[data-slot=scroll-area-content]")

export const Vertical: Story = {
  render: () => (
    <ScrollArea
      regionLabel="Recent activity"
      orientation="vertical"
      className="h-28 w-52 rounded-md border border-border"
    >
      <ul className="p-3">
        {Array.from({ length: 18 }, (_, index) => (
          <li key={index} className="py-1">
            Contact {index + 1} updated
          </li>
        ))}
      </ul>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Recent activity" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(getComputedStyle(viewport).overflowX).toBe("hidden")
    await expect(contentIn(viewport)).toBeNull()
    await waitFor(() => expect(tracksIn(canvasElement)).toHaveLength(1))
    await expect(tracksIn(canvasElement)[0]).toHaveAttribute(
      "data-orientation",
      "vertical"
    )
    const thumb = thumbOf(viewport)
    await expect(thumb.getBoundingClientRect().height).toBeGreaterThan(0)
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    const initial = getComputedStyle(thumb).transform
    viewport.scrollTo({ top: viewport.scrollHeight })
    await waitFor(async () => {
      await expect(viewport).toHaveAttribute("data-overflow-y-start")
      await expect(getComputedStyle(thumb).transform).not.toBe(initial)
    })
  }),
}

export const Fits: Story = {
  render: () => (
    <ScrollArea regionLabel="Summary" orientation="both" className="h-24 w-40">
      <p>Everything fits.</p>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Summary" })
    await waitFor(() => expect(viewport).toHaveAttribute("tabindex", "-1"))
    await expect(tracksIn(canvasElement)).toHaveLength(0)
    await expect(viewport.scrollHeight).toBe(viewport.clientHeight)
  }),
}

export const Both: Story = {
  render: () => (
    <ScrollArea
      regionLabel="Activity grid"
      orientation="both"
      className="h-28 w-40"
    >
      <div className="h-72 w-80 p-2">Activity grid</div>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Activity grid" })
    await waitFor(() => expect(tracksIn(canvasElement)).toHaveLength(2))
    await expect(
      tracksIn(canvasElement).map((track) => track.dataset.orientation)
    ).toEqual(["vertical", "horizontal"])
    await expect(contentIn(viewport)).not.toBeNull()
    await waitFor(() => expect(cornerOf(viewport)).not.toBeNull())
    await expect(getComputedStyle(viewport).overflowX).toBe("scroll")
    await expect(getComputedStyle(viewport).overflowY).toBe("scroll")
    await expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth)
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
  }),
}

export const Horizontal: Story = {
  render: () => (
    <ScrollArea
      regionLabel="Pipeline stages"
      orientation="horizontal"
      className="w-64 rounded-md border border-border"
    >
      <ol className="flex w-max gap-2 p-3">
        {["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"].map(
          (stage) => (
            <li key={stage}>
              <Badge variant="outline">{stage}</Badge>
            </li>
          )
        )}
      </ol>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Pipeline stages" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-x"))
    await expect(viewport).not.toHaveAttribute("data-has-overflow-y")
    await expect(getComputedStyle(viewport).overflowY).toBe("hidden")
    await expect(contentIn(viewport)).not.toBeNull()
    await expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth)
    await waitFor(() => expect(tracksIn(canvasElement)).toHaveLength(1))
    const [track] = tracksIn(canvasElement)
    await expect(track).toHaveAttribute("data-orientation", "horizontal")
    await expect(thumbOf(viewport).getBoundingClientRect().width).toBeLessThan(
      track!.getBoundingClientRect().width
    )
    await expect(viewport).toHaveAttribute("data-overflow-x-end")
    await expect(viewport).not.toHaveAttribute("data-overflow-x-start")
    viewport.scrollTo({ left: viewport.scrollWidth })
    await waitFor(async () => {
      await expect(viewport).toHaveAttribute("data-overflow-x-start")
      await expect(viewport).not.toHaveAttribute("data-overflow-x-end")
    })
    await expect(
      canvas.getByText("Lost").getBoundingClientRect().right
    ).toBeLessThanOrEqual(viewport.getBoundingClientRect().right)
  }),
}

export const HorizontalRtl: Story = {
  render: () => (
    <Direction direction="rtl">
      <ScrollArea
        regionLabel="النشاط"
        orientation="horizontal"
        className="w-28"
      >
        <p className="w-72 pb-3">النشاط الأخير في حساب العميل</p>
      </ScrollArea>
    </Direction>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "النشاط" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-x"))
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    viewport.scrollTo({ left: -80 })
    await waitFor(() =>
      expect(viewport).toHaveAttribute("data-overflow-x-start")
    )
  }),
}

// Content that overflows both axes: Base UI mounts no bar for an axis that
// fits, so only then can a second bar or the corner show up.
function singleBar(orientation: "vertical" | "horizontal"): Story {
  return {
    render: () => (
      <ScrollArea
        regionLabel={`Only ${orientation}`}
        orientation={orientation}
        className="h-28 w-40"
      >
        <div className="h-72 w-80">Both axes overflow</div>
      </ScrollArea>
    ),
    play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
      const viewport = canvas.getByRole("region")
      await waitFor(async () => {
        await expect(viewport).toHaveAttribute("data-has-overflow-x")
        await expect(viewport).toHaveAttribute("data-has-overflow-y")
      })
      // A bar mounts after the overflow is measured; give a wrong one time to.
      await wait(100)
      await expect(
        tracksIn(canvasElement).map((track) => track.dataset.orientation)
      ).toEqual([orientation])
      await expect(cornerOf(viewport)).toBeNull()
    }),
  }
}

export const VerticalOnly: Story = singleBar("vertical")

export const HorizontalOnly: Story = singleBar("horizontal")

export const Keyboard: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Button variant="outline" size="sm" className="self-start">
        Before
      </Button>
      <ScrollArea
        regionLabel="Terms"
        className="h-24 w-64 rounded-md border border-border"
      >
        <p className="p-3">
          {Array.from(
            { length: 12 },
            () => "You agree to the terms of service. "
          ).join("")}
        </p>
      </ScrollArea>
      <Button variant="outline" size="sm" className="self-start">
        After
      </Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Terms" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(viewport).toHaveAttribute("tabindex", "0")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Before" })).toHaveFocus()
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    await expect(viewport.scrollTop).toBe(0)
    await expect(viewport).toHaveAttribute("data-overflow-y-end")
    // Synthetic key events never scroll the browser, so the scroll itself is driven here.
    viewport.scrollTo({ top: viewport.scrollHeight })
    await waitFor(() =>
      expect(viewport).toHaveAttribute("data-overflow-y-start")
    )
    await expect(viewport).not.toHaveAttribute("data-overflow-y-end")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "After" })).toHaveFocus()
  }),
}

/** Without `regionLabel` the viewport has no role and no name. */
export const Unlabeled: Story = {
  render: () => (
    <ScrollArea className="h-20 w-52 rounded-md border border-border">
      <ul className="p-3">
        {Array.from({ length: 10 }, (_, index) => (
          <li key={index}>Item {index + 1}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvasElement.querySelector<HTMLElement>(
      "[data-slot=scroll-area-viewport]"
    )!
    await expect(canvas.queryByRole("region")).toBeNull()
    await expect(viewport).not.toHaveAttribute("role")
    await expect(viewport).not.toHaveAttribute("aria-label")
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
  }),
}

export const MaxHeight: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      {(
        [
          ["Short list", 2],
          ["Long list", 20],
        ] as const
      ).map(([label, length]) => (
        <ScrollArea
          key={label}
          regionLabel={label}
          className="w-40 rounded-md bg-muted/40"
          viewportProps={{ className: "max-h-32" }}
        >
          <ul className="p-3">
            {Array.from({ length }, (_, index) => (
              <li key={index}>Option {index + 1}</li>
            ))}
          </ul>
        </ScrollArea>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const short = canvas.getByRole("region", { name: "Short list" })
    const long = canvas.getByRole("region", { name: "Long list" })
    await waitFor(() => expect(long).toHaveAttribute("data-has-overflow-y"))
    await expect(short).not.toHaveAttribute("data-has-overflow-y")
    await expect(
      short.parentElement!.getBoundingClientRect().height
    ).toBeLessThan(80)
    await expect(long.getBoundingClientRect().height).toBe(128)
    await expect(long.scrollHeight).toBeGreaterThan(long.clientHeight)
    await expect(short).toHaveAttribute("tabindex", "-1")
    await expect(long).toHaveAttribute("tabindex", "0")
  }),
}

export const LongContent: Story = {
  render: () => (
    <ScrollArea
      regionLabel="ประกาศ"
      className="h-28 w-56 rounded-md border border-border"
    >
      <article className="p-3 wrap-anywhere">
        <h3 className="font-semibold">ข้อกำหนดและเงื่อนไขการใช้บริการ</h3>
        <p>
          ผู้ใช้บริการตกลงยอมรับข้อกำหนดและเงื่อนไขทั้งหมดที่ระบุไว้ในเอกสารฉบับนี้โดยไม่มีข้อยกเว้นใดๆทั้งสิ้นและรับทราบว่าบริษัทอาจแก้ไขเปลี่ยนแปลงข้อกำหนดได้ตามความเหมาะสม
        </p>
        <p>
          https://example.com/terms/0123456789012345678901234567890123456789
        </p>
        <p>{Array.from({ length: 6 }, () => "ข้อความเพิ่มเติม ").join("")}</p>
      </article>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "ประกาศ" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(viewport).not.toHaveAttribute("data-has-overflow-x")
    await expect(viewport.scrollWidth).toBe(viewport.clientWidth)
    const link = canvas.getByText(/example\.com/)
    await expect(link.getBoundingClientRect().height).toBeGreaterThan(30)
    await expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(
      viewport.getBoundingClientRect().right
    )
  }),
}

export const Nested: Story = {
  render: () => (
    <ScrollArea
      regionLabel="Conversations"
      className="h-40 w-64 rounded-md border border-border"
    >
      <div className="flex flex-col gap-3 p-3">
        <p>Pinned</p>
        <ScrollArea
          regionLabel="Pinned messages"
          className="h-16 rounded-md border border-border bg-muted/40"
        >
          <ul className="p-2">
            {Array.from({ length: 8 }, (_, index) => (
              <li key={index}>Pinned {index + 1}</li>
            ))}
          </ul>
        </ScrollArea>
        <p>Recent</p>
        <ul>
          {Array.from({ length: 12 }, (_, index) => (
            <li key={index} className="py-1">
              Conversation {index + 1}
            </li>
          ))}
        </ul>
      </div>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const outer = canvas.getByRole("region", { name: "Conversations" })
    const inner = canvas.getByRole("region", { name: "Pinned messages" })
    await waitFor(async () => {
      await expect(outer).toHaveAttribute("data-has-overflow-y")
      await expect(inner).toHaveAttribute("data-has-overflow-y")
    })
    await expect(outer.contains(inner)).toBe(true)
    await waitFor(() => expect(tracksIn(canvasElement)).toHaveLength(2))
    await expect(inner.getBoundingClientRect().width).toBeLessThan(
      outer.getBoundingClientRect().width
    )
    inner.scrollTo({ top: inner.scrollHeight })
    await waitFor(() => expect(inner).toHaveAttribute("data-overflow-y-start"))
    await expect(outer.scrollTop).toBe(0)
    await expect(outer).not.toHaveAttribute("data-overflow-y-start")
    await userEvent.tab()
    await expect(outer).toHaveFocus()
    await userEvent.tab()
    await expect(inner).toHaveFocus()
    await expect(
      within(inner).getByText("Pinned 8").getBoundingClientRect().bottom
    ).toBeLessThanOrEqual(inner.getBoundingClientRect().bottom + 1)
  }),
}

export const ViewportProps: Story = {
  render: function ViewportExample() {
    const onScroll = useRef(fn()).current
    const viewportRef = useRef<HTMLDivElement>(null)
    const [atEnd, setAtEnd] = useState(false)
    return (
      <div className="flex flex-col gap-2">
        <ScrollArea
          regionLabel="Changelog"
          orientation="vertical"
          className="h-24 w-56 rounded-md border border-border"
          overflowEdgeThreshold={8}
          viewportProps={{
            id: "changelog-viewport",
            ref: viewportRef,
            className: "scroll-smooth motion-reduce:scroll-auto",
            onScroll: (event) => {
              onScroll(event)
              const { scrollTop, clientHeight, scrollHeight } =
                event.currentTarget
              setAtEnd(scrollTop + clientHeight >= scrollHeight - 1)
            },
          }}
        >
          <ul className="p-3">
            {Array.from({ length: 15 }, (_, index) => (
              <li key={index}>Version 1.{index}</li>
            ))}
          </ul>
        </ScrollArea>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              viewportRef.current?.scrollTo({
                top: viewportRef.current.scrollHeight,
                behavior: "instant",
              })
            }
          >
            Jump to latest
          </Button>
          <output className="text-sm text-muted-foreground">
            {atEnd ? "At the end" : "More below"}
          </output>
        </div>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Changelog" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(viewport).toHaveAttribute("id", "changelog-viewport")
    // Ours, and upstream's viewport classes are still there.
    await expect(viewport).toHaveClass("scroll-smooth", "size-full")
    await expect(getComputedStyle(viewport).overflowX).toBe("hidden")
    await expect(canvas.getByRole("status")).toHaveTextContent("More below")
    await expect(viewport).toHaveAttribute("data-overflow-y-end")
    await userEvent.click(
      canvas.getByRole("button", { name: "Jump to latest" })
    )
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("At the end")
    )
    await expect(viewport).not.toHaveAttribute("data-overflow-y-end")
    await expect(viewport).toHaveAttribute("data-overflow-y-start")
    // Within the 8px threshold the viewport still counts as being at the end.
    viewport.scrollTo({ top: viewport.scrollTop - 4, behavior: "instant" })
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("More below")
    )
    await expect(viewport).not.toHaveAttribute("data-overflow-y-end")
    viewport.scrollTo({ top: viewport.scrollTop - 20, behavior: "instant" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-overflow-y-end"))
  }),
}

export const TrackClick: Story = {
  render: () => (
    <ScrollArea
      regionLabel="Members"
      className="h-28 w-52 rounded-md border border-border"
    >
      <ul className="p-3">
        {Array.from({ length: 40 }, (_, index) => (
          <li key={index}>Member {index + 1}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Members" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await waitFor(() => expect(tracksIn(canvasElement)).toHaveLength(1))
    const [track] = tracksIn(canvasElement)
    const thumb = thumbOf(viewport)
    await expect(track!.getBoundingClientRect().width).toBe(10)
    await expect(track!.getBoundingClientRect().height).toBe(
      viewport.getBoundingClientRect().height
    )
    const before = thumb.getBoundingClientRect().top
    const trackBox = track!.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseLeft]",
      target: track!,
      coords: {
        x: trackBox.left + trackBox.width / 2,
        y: trackBox.bottom - 8,
      },
    })
    await waitFor(() => expect(viewport.scrollTop).toBeGreaterThan(400))
    await waitFor(() =>
      expect(thumb.getBoundingClientRect().top).toBeGreaterThan(before)
    )
    await expect(viewport).toHaveAttribute("data-overflow-y-start")
  }),
}

const rows = Array.from({ length: 12 }, (_, index) => `Row ${index + 1}`)

export const Matrix: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-3">
      {([undefined, "vertical", "horizontal", "both"] as const).map(
        (orientation) => (
          <ScrollArea
            key={orientation ?? "default"}
            orientation={orientation}
            regionLabel={`Orientation ${orientation ?? "default"}`}
            className="h-32 w-40 rounded-md border border-border"
          >
            <ul className="w-64 p-3">
              {rows.map((row) => (
                <li key={row}>
                  {orientation ?? "default"} {row}
                </li>
              ))}
            </ul>
          </ScrollArea>
        )
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: scroll-area ScrollArea ScrollBar
function UpstreamScrollArea({
  className,
  children,
  ...props
}: ScrollAreaPrimitive.Root.Props) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("cn-scroll-area relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="cn-scroll-area-viewport size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <UpstreamScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function UpstreamScrollBar({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "cn-scroll-area-scrollbar flex touch-none p-px transition-colors select-none",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="cn-scroll-area-thumb relative flex-1 bg-border"
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}
// end upstream-replica

/**
 * With upstream's props only, including a `ScrollBar` of one's own, the DOM
 * and look are upstream's.
 */
export const ScrollAreaMatchesUpstream: Story = {
  render: () => (
    <div className="flex gap-4">
      {(
        [
          [ScrollArea, ScrollBar],
          [UpstreamScrollArea, UpstreamScrollBar],
        ] as const
      ).map(([Area, Bar], index) => (
        <div key={index} data-testid={index ? "theirs" : "ours"}>
          <Area className="h-32 w-40 rounded-md border border-border">
            <ul className="w-64 p-3">
              {rows.map((row) => (
                <li key={row}>{row}</li>
              ))}
            </ul>
            <Bar orientation="horizontal" />
          </Area>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const [ours, theirs] = ["ours", "theirs"].map((id) =>
      canvas.getByTestId(id)
    )
    for (const side of [ours!, theirs!]) {
      await waitFor(async () => {
        await expect(tracksIn(side).length).toBeGreaterThan(0)
        await expect(thumbOf(viewportIn(side)).offsetHeight).toBeGreaterThan(0)
      })
    }
    await waitFor(async () =>
      expectSameSnapshot(snapshot(ours!), snapshot(theirs!))
    )
    // The snapshot compares tags, slots and looks, not attributes.
    await expect(new Set(viewportIn(ours!).getAttributeNames())).toEqual(
      new Set(viewportIn(theirs!).getAttributeNames())
    )
    await expect(viewportIn(ours!)).not.toHaveAttribute("role")
    await expect(viewportIn(ours!)).not.toHaveAttribute("aria-label")
  },
}

function viewportIn(root: HTMLElement) {
  return root.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]")!
}
