import { IconCheck, IconMessage } from "@tabler/icons-react"
import { expect, test } from "vitest"

import {
  Timeline,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@athene-x/ui/components/timeline"

import { box, render } from "../internal/test"

// The main behaviour of the timeline: a list of events, each with an
// indicator hidden from screen readers (a dot when empty, a circle around an
// icon), the time at the end of the title's row and under it when narrow, and
// a line joining each event to the next. Edge cases the stories had were cut
// with the owner's scope (recipe section I).

const slot = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)!

function Approval() {
  return (
    <Timeline aria-label="Activity">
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
      </TimelineItem>
    </Timeline>
  )
}

test("each event is a list item with its time at the end of the title's row and a line to the next", async () => {
  const { canvas } = await render(
    <div className="w-[32rem]">
      <Approval />
    </div>
  )

  const list = canvas.getByRole("list", { name: "Activity" })
  const items = canvas.getAllByRole("listitem")
  expect(items).toHaveLength(3)
  const [first, second, last] = items

  const time = slot(first!, "timeline-time")
  expect(time.tagName).toBe("TIME")
  expect(time).toHaveAttribute("dateTime", "2026-11-12T09:14")
  expect(box(time).right).toBeCloseTo(box(list).right, 0)
  expect(box(time).top).toBe(box(slot(first!, "timeline-title")).top)

  const description = slot(second!, "timeline-description")
  const title = slot(second!, "timeline-title")
  expect(box(description).left).toBe(box(title).left)
  expect(box(description).top).toBeGreaterThanOrEqual(box(title).bottom)

  // The line is each item's ::before; the last one has none.
  const line = getComputedStyle(first!, "::before")
  expect(line.width).toBe("1px")
  expect(line.position).toBe("absolute")
  expect(getComputedStyle(last!, "::before").display).toBe("none")
})

test("an empty indicator draws a dot, an icon sits in a bordered circle, and both are hidden from screen readers", async () => {
  const { canvas } = await render(
    <div className="w-[32rem]">
      <Approval />
    </div>
  )

  const [dotted, withIcon] = canvas
    .getAllByRole("listitem")
    .map((item) => slot(item, "timeline-indicator"))
  expect(dotted).toHaveAttribute("aria-hidden", "true")
  expect(withIcon).toHaveAttribute("aria-hidden", "true")
  // nova: the rail is size-8 and the dot size-2.5.
  expect(box(dotted!).width).toBe(32)
  expect(box(dotted!.firstElementChild!).width).toBe(10)
  expect(getComputedStyle(dotted!).borderTopWidth).toBe("0px")
  expect(withIcon!.querySelector("svg")).not.toBeNull()
  expect(box(withIcon!.querySelector("svg")!).width).toBe(16)
  expect(getComputedStyle(withIcon!).borderTopWidth).toBe("1px")
})

test("in a narrow timeline the time moves under the title", async () => {
  const { canvas, container } = await render(
    <div className="w-64 border border-dashed p-2">
      <Approval />
    </div>
  )

  const frame = container.querySelector(".border-dashed")!
  expect(frame.scrollWidth).toBe(frame.clientWidth)
  const item = canvas.getAllByRole("listitem")[1]!
  const title = slot(item, "timeline-title")
  const time = slot(item, "timeline-time")
  const description = slot(item, "timeline-description")
  expect(box(time).left).toBe(box(title).left)
  expect(box(time).top).toBeGreaterThanOrEqual(box(title).bottom)
  expect(box(description).top).toBeGreaterThanOrEqual(box(time).bottom)
})
