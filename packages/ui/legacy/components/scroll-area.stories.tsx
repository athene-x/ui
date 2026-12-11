import type { Meta, StoryObj } from "@storybook/react-vite"
import { useRef, useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import { ScrollArea } from "@athene-x/ui/components/scroll-area"

const meta = {
  title: "Components/ScrollArea",
  component: ScrollArea,
} satisfies Meta<typeof ScrollArea>

export default meta
type Story = StoryObj<typeof meta>

export const Vertical: Story = {
  render: () => (
    <ScrollArea
      label="Recent activity"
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
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Recent activity" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(getComputedStyle(viewport).overflowX).toBe("hidden")
    const thumb = canvasElement.querySelector("[data-slot=scroll-area-thumb]")!
    await expect(thumb.getBoundingClientRect().height).toBeGreaterThan(0)
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    await expect(getComputedStyle(viewport).boxShadow).not.toBe("none")
    const initial = getComputedStyle(thumb).transform
    viewport.scrollTo({ top: viewport.scrollHeight })
    await waitFor(async () => {
      await expect(viewport).toHaveAttribute("data-overflow-y-start")
      await expect(getComputedStyle(thumb).transform).not.toBe(initial)
    })
  },
}

export const Fits: Story = {
  render: () => (
    <ScrollArea label="Summary" orientation="both" className="h-24 w-40">
      <p>Everything fits.</p>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Summary" })
    await expect(viewport).toHaveAttribute("tabindex", "-1")
    await expect(
      canvasElement.querySelector("[data-slot=scroll-area-scrollbar]")
    ).toBeNull()
    await expect(viewport.scrollHeight).toBe(viewport.clientHeight)
  },
}

export const Both: Story = {
  render: () => (
    <ScrollArea
      label="Activity grid"
      orientation="both"
      className="h-28 w-40"
      viewportProps={{ id: "grid-viewport" }}
    >
      <div className="h-72 w-80 p-2">Activity grid</div>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Activity grid" })
    await expect(viewport).toHaveAttribute("id", "grid-viewport")
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll("[data-slot=scroll-area-scrollbar]")
      ).toHaveLength(2)
    )
    await expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth)
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="bg-background p-2 text-foreground"
        >
          <ScrollArea label={theme} orientation="horizontal" className="w-28">
            <p className="w-72 pb-3">النشاط الأخير في حساب العميل</p>
          </ScrollArea>
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const viewport = canvas.getByRole("region", { name: "bold" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-x"))
    await expect(getComputedStyle(viewport).overflowY).toBe("hidden")
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    viewport.scrollTo({ left: -80 })
    await waitFor(() =>
      expect(viewport).toHaveAttribute("data-overflow-x-start")
    )
    const tracks = [
      ...canvasElement.querySelectorAll("[data-slot=scroll-area-scrollbar]"),
    ]
    await expect(tracks).toHaveLength(3)
    await expect(
      new Set(tracks.map((track) => getComputedStyle(track).backgroundColor))
        .size
    ).toBe(3)
  },
}

const thumbOf = (viewport: HTMLElement) =>
  viewport.parentElement!.querySelector<HTMLElement>(
    "[data-slot=scroll-area-thumb]"
  )!

export const Horizontal: Story = {
  render: () => (
    <ScrollArea
      label="Pipeline stages"
      orientation="horizontal"
      className="w-64 rounded-md border border-border"
    >
      <ol className="flex w-max gap-2 p-3">
        {["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"].map(
          (stage) => (
            <li key={stage}>
              <Badge appearance="outline">{stage}</Badge>
            </li>
          )
        )}
      </ol>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Pipeline stages" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-x"))
    await expect(viewport).not.toHaveAttribute("data-has-overflow-y")
    await expect(getComputedStyle(viewport).overflowY).toBe("hidden")
    await expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth)
    const tracks = canvasElement.querySelectorAll(
      "[data-slot=scroll-area-scrollbar]"
    )
    await expect(tracks).toHaveLength(1)
    await expect(tracks[0]).toHaveAttribute("data-orientation", "horizontal")
    await expect(tracks[0]!.getBoundingClientRect().height).toBe(12)
    const thumb = thumbOf(viewport)
    await expect(thumb.getBoundingClientRect().width).toBeLessThan(
      tracks[0]!.getBoundingClientRect().width
    )
    await expect(getComputedStyle(thumb).cursor).toBe("grab")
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
  },
}

export const Keyboard: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Button variant="outline" size="sm" className="self-start">
        Before
      </Button>
      <ScrollArea
        label="Terms"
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
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Terms" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(viewport).toHaveAttribute("tabindex", "0")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Before" })).toHaveFocus()
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    const ring = getComputedStyle(viewport).boxShadow
    await expect(ring).not.toBe("none")
    // An inset ring stays inside the rounded border instead of being clipped by it.
    await expect(ring).toContain("inset")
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
  },
}

export const Unlabeled: Story = {
  globals: { theme: "dark" },
  render: () => (
    <ScrollArea className="h-20 w-52 rounded-md border border-border">
      <ul className="p-3">
        {Array.from({ length: 10 }, (_, index) => (
          <li key={index}>Item {index + 1}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    await expect(canvas.queryByRole("region")).toBeNull()
    const viewport = canvasElement.querySelector<HTMLElement>(
      "[data-slot=scroll-area-viewport]"
    )!
    await expect(viewport).not.toHaveAttribute("role")
    await expect(viewport).not.toHaveAttribute("aria-label")
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    const track = canvasElement.querySelector<HTMLElement>(
      "[data-slot=scroll-area-scrollbar]"
    )!
    const thumb = thumbOf(viewport)
    await expect(getComputedStyle(track).backgroundColor).not.toBe(
      getComputedStyle(thumb).backgroundColor
    )
    await expect(getComputedStyle(viewport).borderRadius).toBe(
      getComputedStyle(viewport.parentElement!).borderRadius
    )
  },
}

export const MaxHeight: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      <ScrollArea
        label="Short list"
        className="max-h-32 w-40 rounded-md bg-muted/40"
      >
        <ul className="p-3">
          {["Alpha", "Beta"].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </ScrollArea>
      <ScrollArea
        label="Long list"
        className="max-h-32 w-40 rounded-md bg-muted/40"
      >
        <ul className="p-3">
          {Array.from({ length: 20 }, (_, index) => (
            <li key={index}>Option {index + 1}</li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  ),
  play: async ({ canvas }) => {
    const short = canvas.getByRole("region", { name: "Short list" })
    const long = canvas.getByRole("region", { name: "Long list" })
    await waitFor(() => expect(long).toHaveAttribute("data-has-overflow-y"))
    await expect(short).not.toHaveAttribute("data-has-overflow-y")
    await expect(
      short.parentElement!.getBoundingClientRect().height
    ).toBeLessThan(80)
    await expect(short.getBoundingClientRect().height).toBe(short.scrollHeight)
    await expect(long.parentElement!.getBoundingClientRect().height).toBe(128)
    await expect(long.getBoundingClientRect().height).toBe(128)
    await expect(long.getBoundingClientRect().bottom).toBe(
      long.parentElement!.getBoundingClientRect().bottom
    )
    await expect(long.scrollHeight).toBeGreaterThan(long.clientHeight)
    await expect(short).toHaveAttribute("tabindex", "-1")
    await expect(long).toHaveAttribute("tabindex", "0")
  },
}

export const LongContent: Story = {
  render: () => (
    <ScrollArea
      label="ประกาศ"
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
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "ประกาศ" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(viewport).not.toHaveAttribute("data-has-overflow-x")
    await expect(viewport.scrollWidth).toBe(viewport.clientWidth)
    const heading = canvas.getByRole("heading", {
      name: "ข้อกำหนดและเงื่อนไขการใช้บริการ",
    })
    await expect(heading.getBoundingClientRect().right).toBeLessThanOrEqual(
      viewport.getBoundingClientRect().right
    )
    await expect(getComputedStyle(heading).fontSize).toBe("16px")
    const link = canvas.getByText(/example\.com/)
    await expect(link.getBoundingClientRect().height).toBeGreaterThan(30)
    await expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(
      viewport.getBoundingClientRect().right
    )
  },
}

export const Nested: Story = {
  render: () => (
    <ScrollArea
      label="Conversations"
      className="h-40 w-64 rounded-md border border-border"
    >
      <div className="flex flex-col gap-3 p-3">
        <p>Pinned</p>
        <ScrollArea
          label="Pinned messages"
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
  play: async ({ canvas, canvasElement }) => {
    const outer = canvas.getByRole("region", { name: "Conversations" })
    const inner = canvas.getByRole("region", { name: "Pinned messages" })
    await waitFor(async () => {
      await expect(outer).toHaveAttribute("data-has-overflow-y")
      await expect(inner).toHaveAttribute("data-has-overflow-y")
    })
    await expect(outer.contains(inner)).toBe(true)
    await expect(
      canvasElement.querySelectorAll("[data-slot=scroll-area-scrollbar]")
    ).toHaveLength(2)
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
  },
}

export const ViewportProps: Story = {
  render: function ViewportExample() {
    const onScroll = useRef(fn()).current
    const viewportRef = useRef<HTMLDivElement>(null)
    const [atEnd, setAtEnd] = useState(false)
    return (
      <div className="flex flex-col gap-2">
        <ScrollArea
          label="Changelog"
          className="h-24 w-56 rounded-md border border-border"
          overflowEdgeThreshold={8}
          viewportProps={{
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
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Changelog" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    await expect(viewport).toHaveClass("scroll-smooth")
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
  },
}

export const TrackClick: Story = {
  render: () => (
    <ScrollArea
      label="Members"
      className="h-28 w-52 rounded-md border border-border"
    >
      <ul className="p-3">
        {Array.from({ length: 40 }, (_, index) => (
          <li key={index}>Member {index + 1}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "Members" })
    await waitFor(() => expect(viewport).toHaveAttribute("data-has-overflow-y"))
    const track = canvasElement.querySelector<HTMLElement>(
      "[data-slot=scroll-area-scrollbar]"
    )!
    const thumb = thumbOf(viewport)
    await expect(track.getBoundingClientRect().width).toBe(12)
    await expect(track.getBoundingClientRect().height).toBe(
      viewport.getBoundingClientRect().height
    )
    const ratio = viewport.clientHeight / viewport.scrollHeight
    // Content this long would give a 12px thumb; it stays at least 16px so it can be grabbed.
    await expect(ratio * track.getBoundingClientRect().height).toBeLessThan(16)
    await expect(thumb.getBoundingClientRect().height).toBe(16)
    const before = thumb.getBoundingClientRect().top
    const trackBox = track.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseLeft]",
      target: track,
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
  },
}
