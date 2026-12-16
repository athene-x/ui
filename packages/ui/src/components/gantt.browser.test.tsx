import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import {
  Gantt,
  GanttBar,
  GanttRow,
  GanttTimeline,
} from "@athene-x/ui/components/gantt"

import { box, render } from "../internal/test"

// The main behaviour of the timeline: bars sit on their days, overlapping
// bars stack into lanes, screen readers hear each bar's dates and clipped
// edges, and a bar with onClick is a button reached with Tab. Edge cases
// were cut with the owner's scope (recipe section I). Every Gantt passes
// today={null}, so nothing scrolls the timeline while it is measured.

const dec = (day: number) => new Date(2026, 11, day)

function slot(root: HTMLElement, name: string) {
  return [...root.querySelectorAll<HTMLElement>(`[data-slot=${name}]`)]
}

function rangeText(start: Date, end: Date, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatRange(start, end)
}

// Rows and bars are named by visually hidden text, not aria-label, which
// screen readers in browse mode often skip on list items.
function srItems(root: HTMLElement, name: string | RegExp) {
  return [
    ...root.querySelectorAll<HTMLElement>(
      "[data-slot=gantt-row-name], [data-slot=gantt-row-jump], [data-slot=gantt-bar-name]"
    ),
  ]
    .filter((node) =>
      typeof name === "string"
        ? node.textContent === name
        : name.test(node.textContent ?? "")
    )
    .map((node) => node.closest("li")!)
}

function item(root: HTMLElement, name: string | RegExp) {
  const [found] = srItems(root, name)
  if (!found) throw new Error(`No row or bar named ${String(name)}`)
  return found
}

function dayLeft(root: HTMLElement, day: number) {
  return box(slot(root, "gantt-unit")[day - 1]!).left
}

test("bars sit on their days, share a lane until they overlap, and name their dates and clipped edges for screen readers", async () => {
  const warn = vi.spyOn(console, "warn")
  try {
    const { container } = await render(
      <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
        <GanttTimeline>
          <GanttRow id="design" label="Design login">
            <GanttBar
              id="design"
              start={dec(3)}
              end={dec(5)}
              label="Design login"
            >
              Design login
            </GanttBar>
          </GanttRow>
          <GanttRow id="sk" label="Somchai">
            <GanttBar id="a" start={dec(1)} end={dec(5)} label="Login" />
            <GanttBar id="b" start={dec(6)} end={dec(8)} label="Review" />
            <GanttBar id="c" start={dec(5)} end={dec(7)} label="Hotfix" />
          </GanttRow>
          <GanttRow id="pn" label="Preeya">
            <GanttBar id="d" start={dec(2)} end={dec(4)} label="API" />
          </GanttRow>
          <GanttRow id="early" label="Early">
            <GanttBar
              id="early"
              start={new Date(2026, 10, 28)}
              end={dec(2)}
              label="Early"
            />
          </GanttRow>
          <GanttRow id="late" label="Late">
            <GanttBar id="late" start={dec(12)} end={dec(20)} label="Late" />
          </GanttRow>
          <GanttRow id="january" label="January">
            <GanttBar
              id="jan"
              start={new Date(2027, 0, 5)}
              end={new Date(2027, 0, 6)}
              label="January"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    )

    // The header: one 40px cell a day, weekends marked, the month above.
    const days = slot(container, "gantt-unit")
    expect(days).toHaveLength(14)
    expect(days.map((day) => box(day).width)).toEqual(Array(14).fill(40))
    expect(
      days
        .filter((day) => day.hasAttribute("data-weekend"))
        .map((day) => day.textContent)
    ).toEqual(["5", "6", "12", "13"])
    expect(slot(container, "gantt-period")[0]).toHaveTextContent(
      "December 2026"
    )

    // A bar starts on its first day and spans its days, at Button's height.
    const design = item(container, `Design login, ${rangeText(dec(3), dec(5))}`)
    const bar = design.querySelector("[data-slot=gantt-bar]")!
    expect(Math.abs(box(bar).left - dayLeft(container, 3))).toBeLessThanOrEqual(
      1
    )
    expect(box(bar).width).toBe(120)
    expect(box(bar).height).toBe(32)

    // Login and Review don't overlap and share the first lane; Hotfix
    // overlaps both and takes the next lane, so Somchai's row is taller.
    const top = (name: string) =>
      box(item(container, new RegExp(`^${name},`))).top
    expect(top("Login")).toBe(top("Review"))
    expect(top("Hotfix") - top("Login")).toBe(36)
    expect(box(item(container, "Somchai")).height).toBeGreaterThan(
      box(item(container, "Preeya")).height
    )

    // Bars cut by the range show a chevron and say so.
    const early = item(
      container,
      `Early, ${rangeText(new Date(2026, 10, 28), dec(2))}, Starts before this range`
    )
    expect(
      early.querySelector("[data-slot=gantt-bar-clip-start]")
    ).not.toBeNull()
    expect(early.querySelector("[data-slot=gantt-bar-clip-end]")).toBeNull()
    const late = item(container, /^Late,.*, Continues after this range$/)
    expect(late.querySelector("[data-slot=gantt-bar-clip-end]")).not.toBeNull()
    expect(late.querySelector("[data-slot=gantt-bar-clip-start]")).toBeNull()

    // A row whose bars are all outside the range keeps its name, no bar.
    expect(item(container, "January")).toBeVisible()
    expect(srItems(container, /^January,/)).toHaveLength(0)
    expect(
      item(container, "January").querySelector("[data-slot=gantt-bar]")
    ).toBeNull()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})

test("a clickable bar is reached with Tab from the timeline and opens with Enter, while a plain bar is not a button", async () => {
  const onClick = vi.fn()
  const { canvas } = await render(
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r1" label="Design">
          <GanttBar
            id="open"
            start={dec(2)}
            end={dec(3)}
            label="Design"
            onClick={onClick}
          >
            Design
          </GanttBar>
        </GanttRow>
        <GanttRow id="r2" label="Plain">
          <GanttBar id="plain" start={dec(2)} end={dec(3)} label="Plain">
            Plain
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
  const button = canvas.getByRole("button", {
    name: `Design, ${rangeText(dec(2), dec(3))}`,
  })
  const unfocused = getComputedStyle(button).boxShadow

  canvas.getByRole("region", { name: "Timeline" }).focus()
  await userEvent.tab()
  expect(button).toHaveFocus()
  // The focus ring shows.
  expect(getComputedStyle(button).boxShadow).not.toBe(unfocused)

  await userEvent.keyboard("{Enter}")
  expect(onClick).toHaveBeenCalledOnce()

  // The plain bar is not a stop: the next Tab leaves the timeline.
  await userEvent.tab()
  expect(button).not.toHaveFocus()
  expect(canvas.getByRole("region", { name: "Timeline" })).not.toContainElement(
    document.activeElement as HTMLElement
  )
  expect(canvas.getByRole("button", { name: /^Design/ })).toBe(button)
  expect(canvas.queryByRole("button", { name: /^Plain/ })).toBeNull()
})
